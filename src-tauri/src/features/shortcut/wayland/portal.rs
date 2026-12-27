use ashpd::desktop::global_shortcuts::{
    BindShortcuts, GlobalShortcuts, NewShortcut, Shortcut, ShortcutsChanged,
};
use ashpd::desktop::{Request, Session};
use futures_util::StreamExt;
use log::{debug, error, info, warn};
use tauri::{AppHandle, Emitter, Manager};
use tokio::sync::{mpsc, oneshot};

use super::actions::{handle_activated, handle_deactivated};
use super::dconf;
use super::{ManagedWaylandCommandSender, ManagedWaylandState, WaylandCommand};
use crate::actions::ACTION_MAP;
use crate::features::shortcut::combo::Combo;
use crate::features::shortcut::failures::{self, PortalFailure};
use crate::features::shortcut::portal_trigger::to_portal_trigger;
use crate::features::shortcut::WaylandShortcut;
use crate::settings::{self, ShortcutBinding};

struct WaylandManager {
    portal: GlobalShortcuts<'static>,
    session: Session<'static, GlobalShortcuts<'static>>,
    app: AppHandle,
    commands: mpsc::Receiver<WaylandCommand>,
}

#[derive(Clone, Copy)]
struct PortalContext<'a> {
    portal: &'a GlobalShortcuts<'static>,
    app: &'a AppHandle,
}

pub async fn init_wayland_shortcuts(app: &AppHandle) -> Result<(), PortalFailure> {
    start_manager(app)
        .await
        .inspect_err(|failure| record_outage(app, *failure))
}

async fn start_manager(app: &AppHandle) -> Result<(), PortalFailure> {
    info!("[Wayland] Initializing shortcuts through XDG Desktop Portal");
    log_environment();
    let (command_sender, command_receiver) = mpsc::channel(8);
    store_command_sender(app, command_sender);
    let (init_sender, init_receiver) = oneshot::channel();
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Err(failure) = manager_task(app, command_receiver, init_sender).await {
            error!("[Wayland] Manager task exited: {failure:?}");
        }
    });
    init_receiver.await.map_err(|_| PortalFailure::NoPortal)?
}

fn log_environment() {
    debug!(
        "[Wayland] XDG_SESSION_TYPE={:?}",
        std::env::var("XDG_SESSION_TYPE")
    );
    debug!(
        "[Wayland] WAYLAND_DISPLAY={:?}",
        std::env::var("WAYLAND_DISPLAY")
    );
    debug!(
        "[Wayland] XDG_CURRENT_DESKTOP={:?}",
        std::env::var("XDG_CURRENT_DESKTOP")
    );
}

fn store_command_sender(app: &AppHandle, sender: mpsc::Sender<WaylandCommand>) {
    let Some(state) = app.try_state::<ManagedWaylandCommandSender>() else {
        return;
    };
    // guard must be a local so it drops before the state it borrows
    let Ok(mut stored) = state.lock() else {
        return;
    };
    *stored = Some(sender);
}

async fn manager_task(
    app: AppHandle,
    commands: mpsc::Receiver<WaylandCommand>,
    init_sender: oneshot::Sender<Result<(), PortalFailure>>,
) -> Result<(), PortalFailure> {
    let manager_result = WaylandManager::connect(app, commands).await;
    let mut manager = match manager_result {
        Ok(manager) => manager,
        Err(failure) => {
            let _ = init_sender.send(Err(failure));
            return Err(failure);
        }
    };
    let initial_result = manager.bind().await;
    let _ = init_sender.send(initial_result);
    initial_result?;
    manager.run().await
}

impl WaylandManager {
    async fn connect(
        app: AppHandle,
        commands: mpsc::Receiver<WaylandCommand>,
    ) -> Result<Self, PortalFailure> {
        let portal = GlobalShortcuts::new()
            .await
            .map_err(logged("connect", PortalFailure::NoPortal))?;
        let session = portal
            .create_session()
            .await
            .map_err(logged("create session", PortalFailure::NoPortal))?;
        info!("[Wayland] Connected and created shortcut session");
        Ok(Self {
            portal,
            session,
            app,
            commands,
        })
    }

    async fn bind(&self) -> Result<(), PortalFailure> {
        let context = PortalContext {
            portal: &self.portal,
            app: &self.app,
        };
        bind_shortcuts(context, &self.session).await
    }

    async fn run(&mut self) -> Result<(), PortalFailure> {
        let mut activated = self
            .portal
            .receive_activated()
            .await
            .map_err(logged("receive activated events", PortalFailure::Refused))?;
        let mut deactivated = self
            .portal
            .receive_deactivated()
            .await
            .map_err(logged("receive deactivated events", PortalFailure::Refused))?;
        let mut changed = self
            .portal
            .receive_shortcuts_changed()
            .await
            .map_err(logged("receive shortcut changes", PortalFailure::Refused))?;
        info!("[Wayland] Entering shortcut event loop");

        loop {
            tokio::select! {
                Some(event) = activated.next() => handle_activated(&self.app, event.shortcut_id()),
                Some(event) = deactivated.next() => handle_deactivated(&self.app, event.shortcut_id()),
                Some(event) = changed.next() => handle_changed(&self.app, event),
                Some(command) = self.commands.recv() => {
                    let context = PortalContext { portal: &self.portal, app: &self.app };
                    handle_command(context, &mut self.session, command).await;
                }
                else => break,
            }
        }
        warn!("[Wayland] Portal event streams closed");
        Ok(())
    }
}

/// The person reads the failure; the portal's own words only help in the log.
fn logged<E: std::fmt::Display>(
    operation: &'static str,
    failure: PortalFailure,
) -> impl FnOnce(E) -> PortalFailure {
    move |error| {
        error!("[Wayland] Failed to {operation}: {error}");
        failure
    }
}

async fn handle_command(
    context: PortalContext<'_>,
    session: &mut Session<'static, GlobalShortcuts<'static>>,
    command: WaylandCommand,
) {
    let WaylandCommand::Configure { respond } = command;
    let result = configure(context, session).await;
    let _ = respond.send(result);
}

async fn configure(
    context: PortalContext<'_>,
    session: &mut Session<'static, GlobalShortcuts<'static>>,
) -> Result<(), PortalFailure> {
    let result = context
        .portal
        .configure_shortcuts(session, None, None::<ashpd::ActivationToken>)
        .await;
    match result {
        Ok(()) => Ok(()),
        Err(ashpd::Error::RequiresVersion(required, actual)) => {
            warn!("[Wayland] Portal v{actual}; v{required} required, rebinding");
            rebind(context, session).await
        }
        Err(error) => Err(logged("configure shortcuts", PortalFailure::Refused)(error)),
    }
}

async fn rebind(
    context: PortalContext<'_>,
    session: &mut Session<'static, GlobalShortcuts<'static>>,
) -> Result<(), PortalFailure> {
    if let Err(error) = session.close().await {
        warn!("[Wayland] Failed to close old session: {error}");
    }
    // The old keys died with their session, so a refusal here leaves none
    forget_bound_keys(context.app);
    let new_session = bound_session(context)
        .await
        .inspect_err(|failure| record_outage(context.app, *failure))?;
    *session = new_session;
    Ok(())
}

async fn bound_session(
    context: PortalContext<'_>,
) -> Result<Session<'static, GlobalShortcuts<'static>>, PortalFailure> {
    let session = context
        .portal
        .create_session()
        .await
        .map_err(logged("create replacement session", PortalFailure::Refused))?;
    bind_shortcuts(context, &session).await?;
    Ok(session)
}

fn forget_bound_keys(app: &AppHandle) {
    let Some(state) = app.try_state::<ManagedWaylandState>() else {
        return;
    };
    if let Ok(mut triggers) = state.lock() {
        triggers.clear();
    };
}

fn record_outage(app: &AppHandle, failure: PortalFailure) {
    for binding in active_bindings(app) {
        failures::record(app, failure.of(&binding));
    }
}

async fn bind_shortcuts(
    context: PortalContext<'_>,
    session: &Session<'static, GlobalShortcuts<'static>>,
) -> Result<(), PortalFailure> {
    if let Err(error) = dconf::update_shortcuts(context.app) {
        warn!("[Wayland] Failed to update dconf shortcuts: {error}");
    }
    let bindings = active_bindings(context.app);
    if bindings.is_empty() {
        return Ok(());
    }
    log_bindings(&bindings);
    let shortcuts = requested_shortcuts(&bindings);
    let request = context
        .portal
        .bind_shortcuts(session, &shortcuts, None)
        .await
        .map_err(logged("bind shortcuts", PortalFailure::Refused))?;
    let _ = context
        .app
        .emit("wayland-shortcut-status", "waiting_for_authorization");
    let response = resolve_bind_response(context.app, request).await?;
    let infos = record_shortcuts(context.app, response.shortcuts());
    emit_ready(context.app, &infos);
    Ok(())
}

fn active_bindings(app: &AppHandle) -> Vec<ShortcutBinding> {
    settings::get_settings(app)
        .bindings
        .into_values()
        .filter(|binding| ACTION_MAP.contains_key(&binding.id))
        .collect()
}

fn log_bindings(bindings: &[ShortcutBinding]) {
    for binding in bindings {
        info!(
            "[Wayland] Preparing '{}': {}",
            binding.id, binding.current_binding
        );
    }
}

fn requested_shortcuts(bindings: &[ShortcutBinding]) -> Vec<NewShortcut> {
    bindings
        .iter()
        .map(|binding| {
            let trigger = Combo::parse(&binding.current_binding)
                .ok()
                .map(|combo| to_portal_trigger(&combo));
            NewShortcut::new(&binding.id, &binding.description)
                .preferred_trigger(trigger.as_deref())
        })
        .collect()
}

async fn resolve_bind_response(
    app: &AppHandle,
    request: Request<BindShortcuts>,
) -> Result<BindShortcuts, PortalFailure> {
    let response = tauri::async_runtime::spawn_blocking(move || request.response())
        .await
        .map_err(logged("join portal response task", PortalFailure::Refused))?
        .map_err(logged("authorize shortcuts", PortalFailure::Refused));
    if response.is_err() {
        let _ = app.emit("wayland-shortcut-status", "authorization_failed");
    }
    response
}

fn record_shortcuts(app: &AppHandle, shortcuts: &[Shortcut]) -> Vec<WaylandShortcut> {
    let infos = shortcuts.iter().map(bound_shortcut).collect::<Vec<_>>();
    for info in &infos {
        failures::clear(app, &info.id);
    }
    let Some(state) = app.try_state::<ManagedWaylandState>() else {
        return infos;
    };
    if let Ok(mut triggers) = state.lock() {
        triggers.extend(
            infos
                .iter()
                .map(|info| (info.id.clone(), info.trigger.clone())),
        );
    }
    infos
}

fn bound_shortcut(shortcut: &Shortcut) -> WaylandShortcut {
    WaylandShortcut {
        id: shortcut.id().to_string(),
        trigger: shortcut.trigger_description().to_string(),
    }
}

fn emit_ready(app: &AppHandle, infos: &[WaylandShortcut]) {
    info!("[Wayland] Bound {} shortcut(s)", infos.len());
    let _ = app.emit("wayland-shortcuts-ready", infos);
    let _ = app.emit("wayland-shortcut-status", "ready");
}

fn handle_changed(app: &AppHandle, event: ShortcutsChanged) {
    let infos = record_shortcuts(app, event.shortcuts());
    let _ = app.emit("wayland-shortcuts-changed", &infos);
    let _ = app.emit("wayland-shortcut-status", "ready");
    info!("[Wayland] Updated {} shortcut(s)", infos.len());
}

/// A manager that ended, after a refused dialog for one, starts over and asks for every shortcut again.
pub async fn request_configure(app: &AppHandle) -> Result<(), PortalFailure> {
    let Some(sender) = running_manager(app) else {
        info!("[Wayland] No shortcut manager running, starting one");
        return init_wayland_shortcuts(app).await;
    };
    let (respond, response) = oneshot::channel();
    sender
        .send(WaylandCommand::Configure { respond })
        .await
        .map_err(logged("reach the manager task", PortalFailure::Refused))?;
    response.await.map_err(logged(
        "hear back from the manager task",
        PortalFailure::Refused,
    ))?
}

fn running_manager(app: &AppHandle) -> Option<mpsc::Sender<WaylandCommand>> {
    let state = app.try_state::<ManagedWaylandCommandSender>()?;
    // a guard held by the tail expression would outlive the `state` it borrows
    let sender = state.lock().ok()?.clone();
    sender.filter(|sender| !sender.is_closed())
}
