use super::layout::{
    compute_overlay_geometry_for_size, overlay_mode_is_resident, overlay_window_dimensions,
    placement_is_side_docked, MonitorBounds, OverlayFrame, OverlayPlacement, OverlayPresentation,
    RecordingOverlayMode,
};
use super::monitor::OverlayNotchGeometry;
use crate::settings::{OverlayDockEdge, OverlayPosition};

/// Shared with the island's CSS and the e2e fixture via resident-geometry.json; a test keeps them equal.
pub(super) const SURFACE_INSET: f64 = 4.0;
/// Resident sizes include both shoulders, as drawn by dock-silhouette.ts.
const RESTING_SLIVER: (f64, f64) = (72.0, 8.0);
/// The opened dock is the same object at every edge, only turned.
const DOCK_LENGTH: f64 = 200.0;
const DOCK_DEPTH: f64 = 40.0;
/// Centre of the rounded end the grip sits in.
const GRIP_ALONG: f64 = 30.0;

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct OverlaySurface {
    pub(super) island: OverlayFrame,
    pub(super) monitor: MonitorBounds,
    pub(super) window: OverlayFrame,
}

#[derive(Clone, Copy, Debug)]
pub(super) struct SurfaceRequest {
    pub(super) mode: RecordingOverlayMode,
    pub(super) monitor: MonitorBounds,
    pub(super) notch: Option<OverlayNotchGeometry>,
    pub(super) placement: OverlayPlacement,
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OverlayBoxPayload {
    pub(crate) height: f64,
    pub(crate) width: f64,
    pub(crate) x: f64,
    pub(crate) y: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OverlayNotchBoxPayload {
    pub(crate) height: f64,
    pub(crate) width: f64,
    pub(crate) x: f64,
}

#[derive(Clone, Copy, Debug, PartialEq, serde::Deserialize, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OverlayOriginPayload {
    pub(crate) x: f64,
    pub(crate) y: f64,
}

/// Island boxes are window-local, so a pure window move never re-animates.
#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OverlaySurfacePayload {
    pub(crate) anchor: OverlayDockEdge,
    pub(crate) island: OverlayBoxPayload,
    pub(crate) notch: Option<OverlayNotchBoxPayload>,
    pub(crate) presentation: OverlayPresentation,
    pub(crate) window: OverlayOriginPayload,
}

impl OverlaySurfacePayload {
    /// Window-local middle of the grip, the one point a lifted dock keeps from edge to edge.
    pub(super) fn grip_center(&self) -> (f64, f64) {
        let across = DOCK_DEPTH / 2.0;
        let (x, y) = match self.anchor {
            OverlayDockEdge::Left | OverlayDockEdge::Right => (across, GRIP_ALONG),
            OverlayDockEdge::Bottom | OverlayDockEdge::Top => (GRIP_ALONG, across),
        };
        (self.island.x + x, self.island.y + y)
    }
}

struct SurfaceInsets {
    bottom: f64,
    left: f64,
    right: f64,
    top: f64,
}

/// A resident hangs from its edge, so only the sides away from it keep an inset.
fn surface_insets(mode: RecordingOverlayMode, placement: OverlayPlacement) -> SurfaceInsets {
    let mut insets = SurfaceInsets {
        bottom: SURFACE_INSET,
        left: SURFACE_INSET,
        right: SURFACE_INSET,
        top: SURFACE_INSET,
    };
    if overlay_mode_is_resident(mode) {
        match placement.resolved_anchor() {
            OverlayDockEdge::Bottom => insets.bottom = 0.0,
            OverlayDockEdge::Left => insets.left = 0.0,
            OverlayDockEdge::Right => insets.right = 0.0,
            OverlayDockEdge::Top => insets.top = 0.0,
        }
    }
    insets
}

/// The notch owns its screen's top strip — top-anchored surfaces start below, the window keeps the strip to paint.
fn notch_top_inset(placement: OverlayPlacement, notch: Option<OverlayNotchGeometry>) -> f64 {
    match notch {
        Some(notch) if placement.resolved_anchor() == OverlayDockEdge::Top => notch.top_inset,
        _ => 0.0,
    }
}

/// A notification hangs from the notch, so it follows an off-centre one; a dock keeps its dropped spot.
fn notch_center_shift(mode: RecordingOverlayMode, notch: Option<OverlayNotchGeometry>) -> f64 {
    match notch {
        Some(notch) if !overlay_mode_is_resident(mode) => notch.center_offset,
        _ => 0.0,
    }
}

/// A side dock keeps one size — growing under the pointer would shift the icons the user is aiming at.
fn resident_island_dimensions(
    mode: RecordingOverlayMode,
    placement: OverlayPlacement,
) -> (f64, f64) {
    if placement_is_side_docked(placement) {
        return (DOCK_DEPTH, DOCK_LENGTH);
    }
    if mode == RecordingOverlayMode::Compact {
        return RESTING_SLIVER;
    }
    (DOCK_LENGTH, DOCK_DEPTH)
}

/// The island plus an inset on every side but the one it hangs from.
pub(super) fn resident_window_dimensions(
    mode: RecordingOverlayMode,
    placement: OverlayPlacement,
) -> (f64, f64) {
    let (width, height) = resident_island_dimensions(mode, placement);
    if placement_is_side_docked(placement) {
        return (width + SURFACE_INSET, height + 2.0 * SURFACE_INSET);
    }
    (width + 2.0 * SURFACE_INSET, height + SURFACE_INSET)
}

fn clamped_origin(origin: f64, size: f64, bound_origin: f64, bound_size: f64) -> f64 {
    if size >= bound_size {
        return bound_origin;
    }
    origin.clamp(bound_origin, bound_origin + bound_size - size)
}

fn window_frame(request: SurfaceRequest) -> OverlayFrame {
    let (base_width, base_height) = overlay_window_dimensions(request.mode, request.placement);
    let width = base_width.min(request.monitor.width);
    let height = (base_height + notch_top_inset(request.placement, request.notch))
        .min(request.monitor.height);
    let (x, y, width, height) =
        compute_overlay_geometry_for_size(request.monitor, request.placement, width, height);
    OverlayFrame {
        height,
        width,
        x: clamped_origin(
            x + notch_center_shift(request.mode, request.notch),
            width,
            request.monitor.x,
            request.monitor.width,
        ),
        y,
    }
}

fn island_content_box(window: OverlayFrame, request: SurfaceRequest) -> OverlayFrame {
    let insets = surface_insets(request.mode, request.placement);
    let top = insets.top + notch_top_inset(request.placement, request.notch);
    OverlayFrame {
        height: (window.height - top - insets.bottom).max(0.0),
        width: (window.width - insets.left - insets.right).max(0.0),
        x: window.x + insets.left,
        y: window.y + top,
    }
}

fn aligned_island(
    content: OverlayFrame,
    size: (f64, f64),
    anchor: OverlayDockEdge,
) -> OverlayFrame {
    let (width, height) = size;
    let centered_x = content.x + (content.width - width) / 2.0;
    let centered_y = content.y + (content.height - height) / 2.0;
    let (x, y) = match anchor {
        OverlayDockEdge::Bottom => (centered_x, content.y + content.height - height),
        OverlayDockEdge::Left => (content.x, centered_y),
        OverlayDockEdge::Right => (content.x + content.width - width, centered_y),
        OverlayDockEdge::Top => (centered_x, content.y),
    };
    OverlayFrame {
        height,
        width,
        x,
        y,
    }
}

pub(super) fn overlay_surface(request: SurfaceRequest) -> OverlaySurface {
    let window = window_frame(request);
    let content = island_content_box(window, request);
    let size = if overlay_mode_is_resident(request.mode) {
        resident_island_dimensions(request.mode, request.placement)
    } else {
        (content.width, content.height)
    };
    OverlaySurface {
        island: aligned_island(content, size, request.placement.resolved_anchor()),
        monitor: request.monitor,
        window,
    }
}

fn union_frames(first: OverlayFrame, second: OverlayFrame) -> OverlayFrame {
    let x = first.x.min(second.x);
    let y = first.y.min(second.y);
    OverlayFrame {
        height: (first.y + first.height).max(second.y + second.height) - y,
        width: (first.x + first.width).max(second.x + second.width) - x,
        x,
        y,
    }
}

/// The window covers both surfaces for the whole morph, so the island slides inside a frame that never moves.
pub(super) fn transition_window(
    monitor: MonitorBounds,
    frames: impl IntoIterator<Item = OverlayFrame>,
    target: OverlayFrame,
) -> OverlayFrame {
    let union = frames.into_iter().fold(target, union_frames);
    let width = union.width.min(monitor.width);
    let height = union.height.min(monitor.height);
    OverlayFrame {
        height,
        width,
        x: clamped_origin(union.x, width, monitor.x, monitor.width),
        y: clamped_origin(union.y, height, monitor.y, monitor.height),
    }
}

fn window_local_box(island: OverlayFrame, window: OverlayFrame) -> OverlayBoxPayload {
    OverlayBoxPayload {
        height: island.height,
        width: island.width,
        x: island.x - window.x,
        y: island.y - window.y,
    }
}

/// Hit testing follows the drawn island out to its screen edge, not the transparent canvas; transient surfaces fill theirs.
pub(super) fn surface_hover_box(
    request: SurfaceRequest,
    window: OverlayFrame,
) -> OverlayBoxPayload {
    if overlay_mode_is_resident(request.mode) {
        return reaching_the_screen_edge(
            island_box(request, window),
            window,
            request.placement.resolved_anchor(),
        );
    }
    OverlayBoxPayload {
        height: window.height,
        width: window.width,
        x: 0.0,
        y: 0.0,
    }
}

/// The pointer pushed into the screen edge still lands on a dock hanging below the notch strip.
fn reaching_the_screen_edge(
    island: OverlayBoxPayload,
    window: OverlayFrame,
    anchor: OverlayDockEdge,
) -> OverlayBoxPayload {
    match anchor {
        OverlayDockEdge::Bottom => OverlayBoxPayload {
            height: window.height - island.y,
            ..island
        },
        OverlayDockEdge::Left => OverlayBoxPayload {
            width: island.x + island.width,
            x: 0.0,
            ..island
        },
        OverlayDockEdge::Right => OverlayBoxPayload {
            width: window.width - island.x,
            ..island
        },
        OverlayDockEdge::Top => OverlayBoxPayload {
            height: island.y + island.height,
            y: 0.0,
            ..island
        },
    }
}

fn notch_box_payload(
    request: SurfaceRequest,
    window: OverlayFrame,
) -> Option<OverlayNotchBoxPayload> {
    let notch = request.notch?;
    let center = request.monitor.x + request.monitor.width / 2.0 + notch.center_offset;
    Some(OverlayNotchBoxPayload {
        height: notch.top_inset,
        width: notch.width,
        x: center - notch.width / 2.0 - window.x,
    })
}

fn island_box(request: SurfaceRequest, window: OverlayFrame) -> OverlayBoxPayload {
    window_local_box(overlay_surface(request).island, window)
}

pub(super) fn overlay_surface_payload(
    request: SurfaceRequest,
    window: OverlayFrame,
) -> Option<OverlaySurfacePayload> {
    if request.placement.position == OverlayPosition::None {
        return None;
    }
    let presentation = if overlay_mode_is_resident(request.mode) {
        OverlayPresentation::Docked
    } else {
        OverlayPresentation::Bar
    };
    Some(OverlaySurfacePayload {
        anchor: request.placement.resolved_anchor(),
        island: island_box(request, window),
        notch: notch_box_payload(request, window),
        presentation,
        window: OverlayOriginPayload {
            x: window.x,
            y: window.y,
        },
    })
}

#[cfg(test)]
#[path = "surface_tests.rs"]
mod tests;
