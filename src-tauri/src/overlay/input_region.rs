//! Where the notification window takes clicks: all around the drawn island they belong to the app underneath.

use super::desktop_frame::desktop_unit;
use super::layout::OverlayFrame;
use super::surface::{OverlayBoxPayload, OverlayOriginPayload};
use super::window::OVERLAY_NOTIFICATION_LABEL;
use log::warn;
use std::sync::Mutex;
use tauri::WebviewWindow;

/// JSON may give a coordinate back one last digit off.
const SAME_ORIGIN_TOLERANCE: f64 = 0.5;

/// The frame Rust asked for, since Linux reports a new size only once the system confirmed it.
static LAID_OUT: Mutex<Option<OverlayFrame>> = Mutex::new(None);

/// Whole desktop units from the window's corner.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
struct InputRegion {
    bottom: i32,
    left: i32,
    right: i32,
    top: i32,
}

/// Rounds outward, because Windows clips the drawing to the region too.
fn input_region(island: OverlayBoxPayload, window: (f64, f64), unit: f64) -> Option<InputRegion> {
    let (right_edge, bottom_edge) = ((window.0 * unit).round(), (window.1 * unit).round());
    let region = InputRegion {
        bottom: ((island.y + island.height) * unit).ceil().min(bottom_edge) as i32,
        left: (island.x * unit).floor().max(0.0) as i32,
        right: ((island.x + island.width) * unit).ceil().min(right_edge) as i32,
        top: (island.y * unit).floor().max(0.0) as i32,
    };
    (region.left < region.right && region.top < region.bottom).then_some(region)
}

fn is_same_origin(first: OverlayOriginPayload, second: OverlayOriginPayload) -> bool {
    (first.x - second.x).abs() <= SAME_ORIGIN_TOLERANCE
        && (first.y - second.y).abs() <= SAME_ORIGIN_TOLERANCE
}

const fn origin_of(frame: OverlayFrame) -> OverlayOriginPayload {
    OverlayOriginPayload {
        x: frame.x,
        y: frame.y,
    }
}

fn has_origin(frame: Option<OverlayFrame>, origin: OverlayOriginPayload) -> bool {
    frame.is_some_and(|frame| is_same_origin(origin_of(frame), origin))
}

fn laid_out() -> Option<OverlayFrame> {
    match LAID_OUT.lock() {
        Ok(frame) => *frame,
        Err(poisoned) => *poisoned.into_inner(),
    }
}

fn replace_laid_out(frame: Option<OverlayFrame>) -> Option<OverlayFrame> {
    let mut laid_out = match LAID_OUT.lock() {
        Ok(laid_out) => laid_out,
        Err(poisoned) => poisoned.into_inner(),
    };
    std::mem::replace(&mut *laid_out, frame)
}

/// Call before the window moves: until the page reports from its new place, the whole window takes clicks.
pub(super) fn follow_frame(
    window: &WebviewWindow,
    frame: Option<OverlayFrame>,
) -> Result<(), String> {
    // the HUD keeps its whole window: its page sees the pointer leave through the ring around the island
    if window.label() != OVERLAY_NOTIFICATION_LABEL {
        return Ok(());
    }
    let previous = replace_laid_out(frame);
    let stays = frame.is_some_and(|frame| has_origin(previous, origin_of(frame)));
    if stays {
        return Ok(());
    }
    limit_input(window, None)
}

/// A box measured before the window moved would lie beside the island, so it frees the whole window.
pub(super) fn take_clicks_on(
    window: &WebviewWindow,
    island: Option<OverlayBoxPayload>,
    origin: OverlayOriginPayload,
) -> Result<(), String> {
    let current = island.filter(|_| has_origin(laid_out(), origin));
    limit_input(window, current)
}

fn limit_input(window: &WebviewWindow, island: Option<OverlayBoxPayload>) -> Result<(), String> {
    let target = window.clone();
    window
        .run_on_main_thread(move || {
            let region = island.and_then(|island| region_in_window(&target, island));
            if let Err(error) = apply_input_region(&target, region) {
                warn!("[Overlay] The notification's margins may block clicks: {error}");
            }
        })
        .map_err(|error| format!("Failed to schedule the overlay's input region: {error}"))
}

fn region_in_window(window: &WebviewWindow, island: OverlayBoxPayload) -> Option<InputRegion> {
    let frame = laid_out()?;
    let unit = desktop_unit(window.scale_factor().ok()?);
    input_region(island, (frame.width, frame.height), unit)
}

/// The panel takes every click in its frame on purpose, see `macos_panel`.
#[cfg(target_os = "macos")]
fn apply_input_region(_window: &WebviewWindow, _region: Option<InputRegion>) -> Result<(), String> {
    Ok(())
}

/// Only a region lets clicks through to another process: a transparent hit test stops at our own thread.
#[cfg(target_os = "windows")]
fn apply_input_region(window: &WebviewWindow, region: Option<InputRegion>) -> Result<(), String> {
    use windows::Win32::Foundation::HWND;
    use windows::Win32::Graphics::Gdi::{CreateRectRgn, DeleteObject, SetWindowRgn};

    let hwnd = window
        .hwnd()
        .map_err(|error| format!("no window handle: {error}"))?;
    // Tauri's HWND comes from its own `windows` crate version, not ours
    let hwnd = HWND(hwnd.0);
    let shape = region.map(|region| unsafe {
        CreateRectRgn(region.left, region.top, region.right, region.bottom)
    });
    if unsafe { SetWindowRgn(hwnd, shape, true) } != 0 {
        return Ok(());
    }
    // Windows owns the region only once it accepted it
    if let Some(shape) = shape {
        let _ = unsafe { DeleteObject(shape.into()) };
    }
    Err("Windows refused the region".to_string())
}

#[cfg(target_os = "linux")]
fn apply_input_region(window: &WebviewWindow, region: Option<InputRegion>) -> Result<(), String> {
    use gtk::cairo::{RectangleInt, Region};
    use gtk::prelude::WidgetExt;

    let gtk_window = window
        .gtk_window()
        .map_err(|error| format!("no GTK window: {error}"))?;
    let shape = region.map(|region| {
        Region::create_rectangle(&RectangleInt::new(
            region.left,
            region.top,
            region.right - region.left,
            region.bottom - region.top,
        ))
    });
    gtk_window.input_shape_combine_region(shape.as_ref());
    // Wayland takes the new shape only with the next painted frame
    gtk_window.queue_draw();
    Ok(())
}

#[cfg(test)]
#[path = "input_region_tests.rs"]
mod tests;
