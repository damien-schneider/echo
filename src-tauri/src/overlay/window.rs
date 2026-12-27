use super::desktop_frame::{apply_desktop_frame, window_frame, DesktopFrame};
use super::glide;
use super::input_region;
#[cfg(not(target_os = "macos"))]
use super::layout::overlay_mode_accepts_keyboard;
use super::layout::{
    overlay_placement_for_mode, OverlayFrame, OverlayPlacement, OverlaySurfaceKind,
    RecordingOverlayMode,
};
#[cfg(target_os = "macos")]
use super::macos_panel;
use super::monitor::{overlay_screen, OverlayScreen};
use super::surface::{
    overlay_surface, overlay_surface_payload, surface_hover_box, transition_window,
    OverlayBoxPayload, OverlaySurface, OverlaySurfacePayload, SurfaceRequest,
};
use crate::settings;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WebviewWindow};

pub(super) const RECORDING_OVERLAY_LABEL: &str = "recording_overlay";
pub(super) const OVERLAY_NOTIFICATION_LABEL: &str = "overlay_notification";
const OVERLAY_SURFACE_EVENT: &str = "overlay-surface";
const OVERLAY_NOTIFICATION_SURFACE_EVENT: &str = "overlay-notification-surface";

struct SurfacePayloads {
    hud: Option<OverlaySurfacePayload>,
    notification: Option<OverlaySurfacePayload>,
}

impl SurfacePayloads {
    fn current(&self, kind: OverlaySurfaceKind) -> Option<OverlaySurfacePayload> {
        match kind {
            OverlaySurfaceKind::Hud => self.hud,
            OverlaySurfaceKind::Notification => self.notification,
        }
    }

    fn replace(&mut self, kind: OverlaySurfaceKind, payload: Option<OverlaySurfacePayload>) {
        match kind {
            OverlaySurfaceKind::Hud => self.hud = payload,
            OverlaySurfaceKind::Notification => self.notification = payload,
        }
    }
}

static SURFACE_PAYLOADS: Mutex<SurfacePayloads> = Mutex::new(SurfacePayloads {
    hud: None,
    notification: None,
});

fn replace_surface_payload(kind: OverlaySurfaceKind, payload: Option<OverlaySurfacePayload>) {
    let mut surfaces = match SURFACE_PAYLOADS.lock() {
        Ok(surfaces) => surfaces,
        Err(poisoned) => poisoned.into_inner(),
    };
    surfaces.replace(kind, payload);
}

pub(super) fn overlay_surface_payload_for(
    kind: OverlaySurfaceKind,
) -> Option<OverlaySurfacePayload> {
    match SURFACE_PAYLOADS.lock() {
        Ok(surfaces) => surfaces.current(kind),
        Err(poisoned) => poisoned.into_inner().current(kind),
    }
}

pub(super) fn surface_window_label(kind: OverlaySurfaceKind) -> &'static str {
    match kind {
        OverlaySurfaceKind::Hud => RECORDING_OVERLAY_LABEL,
        OverlaySurfaceKind::Notification => OVERLAY_NOTIFICATION_LABEL,
    }
}

/// Per-window channel — a broadcast would redraw the HUD against the notification's frame.
fn surface_event_name(kind: OverlaySurfaceKind) -> &'static str {
    match kind {
        OverlaySurfaceKind::Hud => OVERLAY_SURFACE_EVENT,
        OverlaySurfaceKind::Notification => OVERLAY_NOTIFICATION_SURFACE_EVENT,
    }
}

pub(super) fn surface_request(
    screen: OverlayScreen,
    placement: OverlayPlacement,
    mode: RecordingOverlayMode,
) -> SurfaceRequest {
    SurfaceRequest {
        mode,
        monitor: screen.bounds,
        notch: screen.notch,
        placement: overlay_placement_for_mode(placement, mode),
    }
}

pub(super) struct OverlayRender<'a> {
    pub(super) app_handle: &'a AppHandle,
    pub(super) covered: Vec<RecordingOverlayMode>,
    pub(super) kind: OverlaySurfaceKind,
    /// `None` renders nothing — overlay off, or no surface right now.
    pub(super) mode: Option<RecordingOverlayMode>,
}

fn transition_frame(
    screen: OverlayScreen,
    placement: OverlayPlacement,
    covered: Vec<RecordingOverlayMode>,
    target: OverlaySurface,
) -> OverlayFrame {
    transition_window(
        screen.bounds,
        covered
            .into_iter()
            .map(|mode| overlay_surface(surface_request(screen, placement, mode)).window),
        target.window,
    )
}

pub(super) fn render_overlay_surface(render: OverlayRender<'_>) -> Result<(), String> {
    let label = surface_window_label(render.kind);
    let Some(window) = render.app_handle.get_webview_window(label) else {
        return Ok(());
    };
    let Some(mode) = render.mode else {
        return withdraw_overlay_surface(render.app_handle, &window, render.kind);
    };
    let settings = settings::get_settings(render.app_handle);
    let placement = OverlayPlacement::from_settings(&settings);
    // shown before its frame is known, the webview never gets a surface and the window stays empty forever
    let Some(screen) = overlay_screen(render.app_handle) else {
        let _ = withdraw_overlay_surface(render.app_handle, &window, render.kind);
        return Err("No monitor is available for the overlay".to_string());
    };
    show_overlay_window(render.app_handle, &window, label)?;
    let request = surface_request(screen, placement, mode);
    #[cfg(target_os = "linux")]
    present_on_wayland(&window, request);
    let surface = overlay_surface(request);
    let frame = transition_frame(screen, placement, render.covered, surface);
    let payload = overlay_surface_payload(request, frame);
    input_region::follow_frame(&window, Some(frame))?;
    let publish = || {
        replace_surface_payload(render.kind, payload);
        let _ = render
            .app_handle
            .emit_to(label, surface_event_name(render.kind), payload);
    };
    // grow first to keep the island inside the canvas; shrinking, the webview needs the origin before the frame moves
    let grows = frame_grows(&window, frame);
    if !grows {
        publish();
    }
    place_window(
        &window,
        DesktopFrame::on_screen(frame, screen.scale),
        payload.filter(|_| render.kind == OverlaySurfaceKind::Hud),
    )?;
    if grows {
        publish();
    }
    configure_overlay_interaction(
        render.app_handle,
        &window,
        label,
        mode,
        surface_hover_box(request, frame),
    )
}

/// Only the HUD glides: a notification opens where it belongs.
fn place_window(
    window: &WebviewWindow,
    placed: DesktopFrame,
    hud: Option<OverlaySurfacePayload>,
) -> Result<(), String> {
    match hud {
        Some(payload) => glide::place_hud(window, placed, payload.grip_center()),
        None => apply_desktop_frame(window, placed),
    }
}

#[cfg(target_os = "linux")]
fn present_on_wayland(window: &WebviewWindow, request: SurfaceRequest) {
    crate::wayland::present_overlay_window(
        window,
        crate::wayland::IslandSurface {
            accepts_keyboard: overlay_mode_accepts_keyboard(request.mode),
            anchors: super::layout::wayland_anchor_edges(request.placement),
        },
    );
}

fn withdraw_overlay_surface(
    app_handle: &AppHandle,
    window: &WebviewWindow,
    kind: OverlaySurfaceKind,
) -> Result<(), String> {
    let label = surface_window_label(kind);
    replace_surface_payload(kind, None);
    let _ = app_handle.emit_to(
        label,
        surface_event_name(kind),
        Option::<OverlaySurfacePayload>::None,
    );
    input_region::follow_frame(window, None)?;
    hide_overlay_window(app_handle, window, label)
}

fn frame_grows(window: &WebviewWindow, frame: OverlayFrame) -> bool {
    !window_frame(window)
        .is_ok_and(|(current, _)| frame.width <= current.width && frame.height <= current.height)
}

pub(super) fn release_recording_overlay_focus(app_handle: &AppHandle) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        macos_panel::release_key(app_handle, RECORDING_OVERLAY_LABEL)?;
        macos_panel::release_key(app_handle, OVERLAY_NOTIFICATION_LABEL)
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app_handle;
        Ok(())
    }
}

/// Re-ordering a visible window blinks it, so a reposition never pays for a show it does not need.
fn show_overlay_window(
    app_handle: &AppHandle,
    _overlay_window: &WebviewWindow,
    _label: &'static str,
) -> Result<(), String> {
    if _overlay_window.is_visible().unwrap_or(false) {
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    return macos_panel::show(app_handle, _label);
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app_handle;
        _overlay_window
            .show()
            .map_err(|error| format!("Failed to show overlay: {error}"))?;
        #[cfg(target_os = "windows")]
        super::windows_topmost::raise_to_top(_overlay_window);
        Ok(())
    }
}

fn hide_overlay_window(
    app_handle: &AppHandle,
    _overlay_window: &WebviewWindow,
    _label: &'static str,
) -> Result<(), String> {
    if !_overlay_window.is_visible().unwrap_or(true) {
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    return macos_panel::hide(app_handle, _label);
    #[cfg(not(target_os = "macos"))]
    {
        let _ = app_handle;
        _overlay_window
            .hide()
            .map_err(|error| format!("Failed to hide disabled overlay: {error}"))
    }
}

fn configure_overlay_interaction(
    app_handle: &AppHandle,
    _overlay_window: &WebviewWindow,
    _label: &'static str,
    mode: RecordingOverlayMode,
    hover: OverlayBoxPayload,
) -> Result<(), String> {
    #[cfg(target_os = "macos")]
    macos_panel::set_layout(app_handle, _label, mode, hover)?;
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (app_handle, hover);
        let focusable = overlay_mode_accepts_keyboard(mode);
        _overlay_window
            .set_focusable(focusable)
            .map_err(|error| format!("Failed to update overlay focusability: {error}"))?;
        if focusable {
            let _ = _overlay_window.set_focus();
        }
    }
    Ok(())
}

#[cfg(test)]
#[path = "window_tests.rs"]
mod tests;
