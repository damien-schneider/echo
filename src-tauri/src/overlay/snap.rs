use super::desktop_frame::{apply_desktop_frame, DesktopFrame};
use super::drag_preview::{
    grab_along, held_placement, painted_preview, preview_paint, DragSession, PaintedPreview,
    PreviewPaint, SnapTarget,
};
use super::glide::{self, GlidePoint};
use super::layout::{
    MonitorBounds, OverlayFrame, OverlayPlacement, OverlaySurfaceKind, RecordingOverlayMode,
};
#[cfg(target_os = "macos")]
use super::macos_panel;
use super::monitor::{cursor_position, logical_monitor_bounds, overlay_screen};
use super::surface::{overlay_surface, SurfaceRequest};
use super::window::{overlay_surface_payload_for, RECORDING_OVERLAY_LABEL};
use super::window_modes::update_overlay_position;
use crate::settings::{self, OverlayDockEdge, OverlayPosition};
use log::debug;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, WebviewWindow, WebviewWindowBuilder};

pub(super) const SNAP_PREVIEW_LABEL: &str = "recording_overlay_snap_preview";
const SNAP_PREVIEW_EVENT: &str = "overlay-snap-preview";
const SNAP_PREVIEW_DISMISS_EVENT: &str = "overlay-snap-preview-dismiss";
const DRAG_SETTLED_EVENT: &str = "overlay-drag-settled";
/// Drop target always shows the interactive island, never the resting sliver.
const PREVIEW_MODE: RecordingOverlayMode = RecordingOverlayMode::Actions;

static DRAG_SESSION: Mutex<Option<DragSession>> = Mutex::new(None);

fn current_session() -> Option<DragSession> {
    match DRAG_SESSION.lock() {
        Ok(session) => *session,
        Err(poisoned) => **poisoned.get_ref(),
    }
}

fn store_session(next: Option<DragSession>) {
    match DRAG_SESSION.lock() {
        Ok(mut session) => *session = next,
        Err(poisoned) => *poisoned.into_inner() = next,
    }
}

#[cfg(target_os = "macos")]
pub(super) fn drag_is_active() -> bool {
    current_session().is_some()
}

pub(super) fn build_snap_preview(app_handle: &AppHandle) -> Result<WebviewWindow, String> {
    let monitor_bounds = overlay_screen(app_handle)
        .map(|screen| screen.bounds)
        .unwrap_or(MonitorBounds {
            height: 1.0,
            width: 1.0,
            x: 0.0,
            y: 0.0,
        });
    let preview = WebviewWindowBuilder::new(
        app_handle,
        SNAP_PREVIEW_LABEL,
        tauri::WebviewUrl::App("src/overlay/snap-preview.html".into()),
    )
    .title("Echo island snap preview")
    .position(monitor_bounds.x, monitor_bounds.y)
    .inner_size(monitor_bounds.width, monitor_bounds.height)
    .resizable(false)
    .shadow(false)
    .maximizable(false)
    .minimizable(false)
    .closable(false)
    .decorations(false)
    .always_on_top(true)
    .visible_on_all_workspaces(true)
    .skip_taskbar(true)
    .transparent(true)
    .focusable(false)
    .focused(false)
    .visible(false)
    .build()
    .map_err(|error| format!("Failed to build snap preview: {error}"))?;
    #[cfg(target_os = "macos")]
    macos_panel::configure_snap_preview(&preview)?;
    Ok(preview)
}

/// A frame in the logical units of the screen it is on.
struct FrameOnScreen {
    frame: OverlayFrame,
    monitor: MonitorBounds,
    scale: f64,
}

fn pointer_frame(window: &WebviewWindow) -> Result<FrameOnScreen, String> {
    if let Some((cursor_x, cursor_y)) = cursor_position() {
        let monitor = window
            .monitor_from_point(cursor_x, cursor_y)
            .map_err(|error| format!("Failed to resolve pointer monitor: {error}"))?
            .ok_or_else(|| "No monitor contains the pointer".to_string())?;
        #[cfg(target_os = "windows")]
        let logical_cursor = {
            let monitor_scale = monitor.scale_factor();
            (cursor_x / monitor_scale, cursor_y / monitor_scale)
        };
        #[cfg(not(target_os = "windows"))]
        let logical_cursor = (cursor_x, cursor_y);
        return Ok(FrameOnScreen {
            frame: OverlayFrame {
                height: 0.0,
                width: 0.0,
                x: logical_cursor.0,
                y: logical_cursor.1,
            },
            monitor: logical_monitor_bounds(&monitor),
            scale: monitor.scale_factor(),
        });
    }
    window_center_frame(window)
}

fn window_center_frame(window: &WebviewWindow) -> Result<FrameOnScreen, String> {
    let physical_position = window
        .outer_position()
        .map_err(|error| format!("Failed to read overlay position: {error}"))?;
    let physical_size = window
        .outer_size()
        .map_err(|error| format!("Failed to read overlay size: {error}"))?;
    let physical_center_x = f64::from(physical_position.x) + f64::from(physical_size.width) / 2.0;
    let physical_center_y = f64::from(physical_position.y) + f64::from(physical_size.height) / 2.0;
    #[cfg(target_os = "windows")]
    let monitor_point = (physical_center_x, physical_center_y);
    #[cfg(not(target_os = "windows"))]
    let monitor_point = {
        let window_scale = window
            .scale_factor()
            .map_err(|error| format!("Failed to read overlay scale factor: {error}"))?;
        (
            physical_center_x / window_scale,
            physical_center_y / window_scale,
        )
    };
    let monitor = window
        .monitor_from_point(monitor_point.0, monitor_point.1)
        .map_err(|error| format!("Failed to resolve overlay monitor: {error}"))?
        .ok_or_else(|| "No monitor contains the overlay center".to_string())?;
    let monitor_scale = monitor.scale_factor();
    Ok(FrameOnScreen {
        frame: OverlayFrame {
            height: f64::from(physical_size.height) / monitor_scale,
            width: f64::from(physical_size.width) / monitor_scale,
            x: f64::from(physical_position.x) / monitor_scale,
            y: f64::from(physical_position.y) / monitor_scale,
        },
        monitor: logical_monitor_bounds(&monitor),
        scale: monitor_scale,
    })
}

fn resolve_snap_target(app_handle: &AppHandle, session: DragSession) -> Result<SnapTarget, String> {
    let window = app_handle
        .get_webview_window(RECORDING_OVERLAY_LABEL)
        .ok_or_else(|| "Recording overlay window is unavailable".to_string())?;
    let pointer = pointer_frame(&window)?;
    let monitor = pointer.monitor;
    let placement = held_placement(
        monitor,
        pointer.frame,
        session.grab_along,
        session.placement.dock_edge,
    );
    let notch = overlay_screen(app_handle).and_then(|screen| screen.notch);
    let surface = overlay_surface(SurfaceRequest {
        mode: PREVIEW_MODE,
        monitor,
        notch,
        placement,
    });
    Ok(SnapTarget {
        island: surface.island,
        monitor,
        placement,
        scale: pointer.scale,
    })
}

fn paint_snap_preview(
    app_handle: &AppHandle,
    paint: PreviewPaint,
    painted: PaintedPreview,
) -> Result<(), String> {
    if paint == PreviewPaint::Skip {
        return Ok(());
    }
    let preview = app_handle
        .get_webview_window(SNAP_PREVIEW_LABEL)
        .ok_or_else(|| "Recording overlay snap preview is unavailable".to_string())?;
    if paint == PreviewPaint::Mount {
        let whole_screen = OverlayFrame {
            height: painted.monitor.height,
            width: painted.monitor.width,
            x: painted.monitor.x,
            y: painted.monitor.y,
        };
        apply_desktop_frame(
            &preview,
            DesktopFrame::on_screen(whole_screen, painted.scale),
        )?;
    }
    preview
        .emit(SNAP_PREVIEW_EVENT, painted.payload)
        .map_err(|error| format!("Failed to render snap preview: {error}"))?;
    if paint == PreviewPaint::Mount {
        preview
            .show()
            .map_err(|error| format!("Failed to show snap preview: {error}"))?;
        // GTK panics making an unshown window click-through: it has no surface yet.
        preview
            .set_ignore_cursor_events(true)
            .map_err(|error| format!("Failed to make snap preview click-through: {error}"))?;
    }
    Ok(())
}

/// Pointer samples outrun the compositor — whatever the preview already shows is left alone.
pub(super) fn refresh_snap_preview(app_handle: &AppHandle) -> Result<(), String> {
    let Some(session) = current_session() else {
        return Ok(());
    };
    let target = resolve_snap_target(app_handle, session)?;
    let painted = painted_preview(target);
    // A release or cancel can land while the sample above resolves.
    let Some(session) = current_session() else {
        return Ok(());
    };
    store_session(Some(DragSession {
        grab_along: session.grab_along,
        painted: Some(painted),
        placement: target.placement,
    }));
    paint_snap_preview(app_handle, preview_paint(session.painted, painted), painted)
}

/// Read before the OS moves the window — island and pointer still sit where the grab began.
fn grab_on_island(app_handle: &AppHandle, edge: OverlayDockEdge) -> f64 {
    app_handle
        .get_webview_window(RECORDING_OVERLAY_LABEL)
        .and_then(|window| {
            let island = window_center_frame(&window).ok()?;
            let pointer = pointer_frame(&window).ok()?;
            Some(grab_along(edge, island.frame, pointer.frame))
        })
        .unwrap_or_default()
}

pub(super) fn begin_snap_preview(app_handle: &AppHandle) -> Result<(), String> {
    glide::stop();
    let placement = OverlayPlacement::from_settings(&settings::get_settings(app_handle));
    store_session(Some(DragSession {
        grab_along: grab_on_island(app_handle, placement.dock_edge),
        painted: None,
        placement,
    }));
    let result = refresh_snap_preview(app_handle);
    if result.is_err() {
        store_session(None);
    }
    result
}

fn dismiss_preview(app_handle: &AppHandle) -> Result<(), String> {
    let Some(preview) = app_handle.get_webview_window(SNAP_PREVIEW_LABEL) else {
        return Ok(());
    };
    preview
        .emit(SNAP_PREVIEW_DISMISS_EVENT, ())
        .map_err(|error| format!("Failed to dismiss snap preview: {error}"))
}

pub(super) fn cancel_drag(app_handle: &AppHandle) -> Result<(), String> {
    if current_session().is_none() {
        return Ok(());
    }
    store_session(None);
    let dismissed = dismiss_preview(app_handle);
    let _ = app_handle.emit_to(RECORDING_OVERLAY_LABEL, DRAG_SETTLED_EVENT, ());
    dismissed
}

/// Docking mid-flight would grow the shoulders away from the edge — ghost and settle wait for arrival.
fn settle_landed_drop(app_handle: &AppHandle) {
    let landed = app_handle.clone();
    let settle = move || {
        #[cfg(target_os = "macos")]
        super::macos_hover_sync::sync_hover_key_possession(&landed);
        if let Err(error) = dismiss_preview(&landed) {
            debug!("[Overlay] {error}");
        }
        let _ = landed.emit_to(RECORDING_OVERLAY_LABEL, DRAG_SETTLED_EVENT, ());
    };
    if app_handle.run_on_main_thread(settle).is_err() {
        let _ = dismiss_preview(app_handle);
        let _ = app_handle.emit_to(RECORDING_OVERLAY_LABEL, DRAG_SETTLED_EVENT, ());
    }
}

/// Where the OS left the grip when the pointer let go of it.
fn held_grip(app_handle: &AppHandle) -> Option<GlidePoint> {
    let window = app_handle.get_webview_window(RECORDING_OVERLAY_LABEL)?;
    let dropped = window_center_frame(&window).ok()?;
    let grip = overlay_surface_payload_for(OverlaySurfaceKind::Hud)?.grip_center();
    let placed = DesktopFrame::on_screen(dropped.frame, dropped.scale);
    let (x, y) = placed.offset_to(grip);
    Some(GlidePoint {
        x: placed.frame.x + x,
        y: placed.frame.y + y,
    })
}

/// The landing render glides the window on from wherever its grip was let go.
fn land_drop(app_handle: &AppHandle) {
    let Some(held_grip) = held_grip(app_handle) else {
        update_overlay_position(app_handle);
        settle_landed_drop(app_handle);
        return;
    };
    let landed = app_handle.clone();
    glide::arm(held_grip, Box::new(move || settle_landed_drop(&landed)));
    update_overlay_position(app_handle);
    glide::disarm();
}

/// Idempotent — native mouse-up and webview pointer release both land here; first one owns the drop.
pub(super) fn finish_drag(app_handle: &AppHandle) -> Result<(), String> {
    let Some(session) = current_session() else {
        return Ok(());
    };
    store_session(None);
    settings::update_settings(app_handle, |settings| {
        settings.overlay_position = OverlayPosition::Edge;
        settings.overlay_dock_edge = session.placement.dock_edge;
        settings.overlay_dock_offset = session.placement.dock_offset;
    });
    land_drop(app_handle);
    Ok(())
}

pub(super) fn set_dock_edge(app_handle: &AppHandle, edge: &str) -> Result<(), String> {
    let dock_edge = parse_dock_edge(edge)?;
    settings::update_settings(app_handle, |settings| {
        settings.overlay_position = OverlayPosition::Edge;
        settings.overlay_dock_edge = dock_edge;
    });
    update_overlay_position(app_handle);
    Ok(())
}

fn parse_dock_edge(edge: &str) -> Result<OverlayDockEdge, String> {
    match edge {
        "left" => Ok(OverlayDockEdge::Left),
        "right" => Ok(OverlayDockEdge::Right),
        "top" => Ok(OverlayDockEdge::Top),
        "bottom" => Ok(OverlayDockEdge::Bottom),
        _ => Err(format!("Unknown overlay dock edge: {edge}")),
    }
}

#[cfg(test)]
mod tests {
    use super::parse_dock_edge;
    use crate::settings::OverlayDockEdge;

    #[test]
    fn dock_edge_parser_accepts_named_edges_and_rejects_unknown_values() {
        assert_eq!(parse_dock_edge("left"), Ok(OverlayDockEdge::Left));
        assert_eq!(parse_dock_edge("right"), Ok(OverlayDockEdge::Right));
        assert_eq!(parse_dock_edge("top"), Ok(OverlayDockEdge::Top));
        assert_eq!(parse_dock_edge("bottom"), Ok(OverlayDockEdge::Bottom));
        assert_eq!(
            parse_dock_edge("center"),
            Err("Unknown overlay dock edge: center".to_string())
        );
    }
}
