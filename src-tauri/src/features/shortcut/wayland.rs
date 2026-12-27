mod actions;
mod dconf;
mod portal;

use log::{debug, warn};
use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Manager};
use tokio::sync::{mpsc, oneshot};

use super::failures::PortalFailure;
use super::WaylandShortcut;

pub use portal::{init_wayland_shortcuts, request_configure};

pub(crate) enum WaylandCommand {
    Configure {
        respond: oneshot::Sender<Result<(), PortalFailure>>,
    },
}

/// The keys the desktop bound, by binding id; empty while none work.
pub type ManagedWaylandState = Arc<Mutex<HashMap<String, String>>>;
pub type ManagedWaylandCommandSender = Arc<Mutex<Option<mpsc::Sender<WaylandCommand>>>>;

pub fn init_wayland_state(app: &AppHandle) {
    let state: ManagedWaylandState = Arc::default();
    let command_sender: ManagedWaylandCommandSender = Arc::new(Mutex::new(None));
    app.manage(state);
    app.manage(command_sender);
    debug!("[Wayland] Initialized shortcut state");
}

pub fn get_wayland_shortcuts(app: &AppHandle) -> Vec<WaylandShortcut> {
    let Some(state) = app.try_state::<ManagedWaylandState>() else {
        debug!("[Wayland] Shortcut state unavailable");
        return Vec::new();
    };
    let Ok(triggers) = state.lock() else {
        warn!("[Wayland] Failed to lock shortcut state");
        return Vec::new();
    };
    triggers
        .iter()
        .map(|(id, trigger)| WaylandShortcut {
            id: id.clone(),
            trigger: trigger.clone(),
        })
        .collect()
}
