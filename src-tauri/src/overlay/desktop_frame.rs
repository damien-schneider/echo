//! One coordinate space for every screen, since two screens can give a logical unit two different sizes.

use super::layout::OverlayFrame;
use tauri::{Position, Size, WebviewWindow};

/// Only Windows scales each screen apart, so only there is the desktop measured in physical pixels.
pub(super) fn desktop_unit(screen_scale: f64) -> f64 {
    if cfg!(target_os = "windows") {
        screen_scale
    } else {
        1.0
    }
}

/// `unit` is how many desktop units one logical unit takes on the frame's screen.
#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct DesktopFrame {
    pub(super) frame: OverlayFrame,
    unit: f64,
}

impl DesktopFrame {
    pub(super) fn on_screen(frame: OverlayFrame, screen_scale: f64) -> Self {
        Self::in_units(frame, desktop_unit(screen_scale))
    }

    fn in_units(frame: OverlayFrame, unit: f64) -> Self {
        let frame = OverlayFrame {
            height: frame.height * unit,
            width: frame.width * unit,
            x: frame.x * unit,
            y: frame.y * unit,
        };
        Self { frame, unit }
    }

    pub(super) fn at(self, x: f64, y: f64) -> Self {
        Self {
            frame: OverlayFrame { x, y, ..self.frame },
            ..self
        }
    }

    /// From the frame's corner to a point given in the logical units of its screen.
    pub(super) fn offset_to(self, point: (f64, f64)) -> (f64, f64) {
        (point.0 * self.unit, point.1 * self.unit)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum FrameOperation {
    Move,
    Resize,
}

fn frame_operations(current: DesktopFrame, target: DesktopFrame) -> Vec<FrameOperation> {
    // Windows resizes the window itself when a step lands it on a screen of another scale, so both run once more
    if current.unit != target.unit {
        return [FrameOperation::Move, FrameOperation::Resize].repeat(2);
    }
    let grows =
        target.frame.width > current.frame.width || target.frame.height > current.frame.height;
    if grows {
        vec![FrameOperation::Move, FrameOperation::Resize]
    } else {
        vec![FrameOperation::Resize, FrameOperation::Move]
    }
}

/// Windows converts a logical position with the scale of the screen the window is leaving.
#[cfg(target_os = "windows")]
fn window_position(x: f64, y: f64) -> Position {
    Position::Physical(tauri::PhysicalPosition {
        x: x.round() as i32,
        y: y.round() as i32,
    })
}

#[cfg(not(target_os = "windows"))]
fn window_position(x: f64, y: f64) -> Position {
    Position::Logical(tauri::LogicalPosition { x, y })
}

#[cfg(target_os = "windows")]
fn window_size(frame: OverlayFrame) -> Size {
    Size::Physical(tauri::PhysicalSize {
        width: frame.width.round() as u32,
        height: frame.height.round() as u32,
    })
}

#[cfg(not(target_os = "windows"))]
fn window_size(frame: OverlayFrame) -> Size {
    Size::Logical(tauri::LogicalSize {
        width: frame.width,
        height: frame.height,
    })
}

pub(super) fn move_window(window: &WebviewWindow, frame: DesktopFrame) -> Result<(), String> {
    window
        .set_position(window_position(frame.frame.x, frame.frame.y))
        .map_err(|error| format!("Failed to position overlay: {error}"))
}

/// GTK never lets a window that isn't resizable get smaller than its default size.
#[cfg(target_os = "linux")]
fn allow_size(window: &WebviewWindow, frame: OverlayFrame) -> tauri::Result<()> {
    use gtk::prelude::GtkWindowExt;

    let target = window.clone();
    window.run_on_main_thread(move || match target.gtk_window() {
        Ok(gtk_window) => {
            gtk_window.set_default_size(frame.width.round() as i32, frame.height.round() as i32);
        }
        Err(error) => log::warn!("[Overlay] The window may keep its first size: {error}"),
    })
}

#[cfg(not(target_os = "linux"))]
fn allow_size(_window: &WebviewWindow, _frame: OverlayFrame) -> tauri::Result<()> {
    Ok(())
}

pub(super) fn resize_window(window: &WebviewWindow, frame: DesktopFrame) -> Result<(), String> {
    allow_size(window, frame.frame)
        .map_err(|error| format!("Failed to size the overlay's window: {error}"))?;
    window
        .set_size(window_size(frame.frame))
        .map_err(|error| format!("Failed to resize overlay: {error}"))
}

fn current_desktop_frame(window: &WebviewWindow) -> Result<DesktopFrame, String> {
    let (frame, scale) = window_frame(window)
        .map_err(|error| format!("Failed to read the overlay's frame: {error}"))?;
    Ok(DesktopFrame::on_screen(frame, scale))
}

/// The window's frame in the logical units of its own scale, and that scale.
pub(super) fn window_frame(window: &WebviewWindow) -> tauri::Result<(OverlayFrame, f64)> {
    let scale = window.scale_factor()?;
    let position = window.outer_position()?;
    let size = window.inner_size()?;
    let frame = OverlayFrame {
        height: f64::from(size.height) / scale,
        width: f64::from(size.width) / scale,
        x: f64::from(position.x) / scale,
        y: f64::from(position.y) / scale,
    };
    Ok((frame, scale))
}

pub(super) fn apply_desktop_frame(
    window: &WebviewWindow,
    target: DesktopFrame,
) -> Result<(), String> {
    for operation in frame_operations(current_desktop_frame(window)?, target) {
        match operation {
            FrameOperation::Move => move_window(window, target)?,
            FrameOperation::Resize => resize_window(window, target)?,
        }
    }
    Ok(())
}

#[cfg(test)]
#[path = "desktop_frame_tests.rs"]
mod tests;
