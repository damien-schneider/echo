use super::layout::{
    dock_location_from_frame_with_hysteresis, normalized_offset, MonitorBounds, OverlayFrame,
    OverlayPlacement,
};
use crate::settings::{OverlayDockEdge, OverlayPosition};

/// The held grip must clear the diagonal by this much before the dock edge flips.
const SNAP_EDGE_HYSTERESIS: f64 = 32.0;

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(super) struct SnapPreviewPayload {
    pub(super) anchor: OverlayDockEdge,
    pub(super) height: f64,
    pub(super) width: f64,
    pub(super) x: f64,
    pub(super) y: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct SnapTarget {
    pub(super) island: OverlayFrame,
    pub(super) monitor: MonitorBounds,
    pub(super) placement: OverlayPlacement,
    pub(super) scale: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct PaintedPreview {
    pub(super) monitor: MonitorBounds,
    pub(super) payload: SnapPreviewPayload,
    pub(super) scale: f64,
}

/// The placement a release would keep, plus the silhouette already on screen.
#[derive(Clone, Copy, Debug)]
pub(super) struct DragSession {
    /// From the pointer to the dock's middle, along whichever edge it hangs from.
    pub(super) grab_along: f64,
    pub(super) painted: Option<PaintedPreview>,
    pub(super) placement: OverlayPlacement,
}

fn center(frame: OverlayFrame) -> (f64, f64) {
    (frame.x + frame.width / 2.0, frame.y + frame.height / 2.0)
}

pub(super) fn grab_along(
    edge: OverlayDockEdge,
    island: OverlayFrame,
    pointer: OverlayFrame,
) -> f64 {
    let (island_x, island_y) = center(island);
    let (pointer_x, pointer_y) = center(pointer);
    match edge {
        OverlayDockEdge::Left | OverlayDockEdge::Right => island_y - pointer_y,
        OverlayDockEdge::Bottom | OverlayDockEdge::Top => island_x - pointer_x,
    }
}

/// The grip is what the user holds: it picks the edge, and the dock unfolds from it whichever way that edge runs.
pub(super) fn held_placement(
    monitor: MonitorBounds,
    pointer: OverlayFrame,
    grab_along: f64,
    held_edge: OverlayDockEdge,
) -> OverlayPlacement {
    let (dock_edge, grip_offset) = dock_location_from_frame_with_hysteresis(
        monitor,
        pointer,
        Some(held_edge),
        SNAP_EDGE_HYSTERESIS,
    );
    let edge_length = match dock_edge {
        OverlayDockEdge::Left | OverlayDockEdge::Right => monitor.height,
        OverlayDockEdge::Bottom | OverlayDockEdge::Top => monitor.width,
    };
    OverlayPlacement {
        dock_edge,
        dock_offset: normalized_offset(grip_offset + grab_along / edge_length),
        position: OverlayPosition::Edge,
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum PreviewPaint {
    /// Re-frame the window over the target monitor, publish, then reveal it.
    Mount,
    Publish,
    Skip,
}

/// Whole logical pixels: sub-pixel pointer travel must not repaint a frame.
pub(super) fn painted_preview(target: SnapTarget) -> PaintedPreview {
    PaintedPreview {
        monitor: target.monitor,
        payload: SnapPreviewPayload {
            anchor: target.placement.resolved_anchor(),
            height: target.island.height.round(),
            width: target.island.width.round(),
            x: (target.island.x - target.monitor.x).round(),
            y: (target.island.y - target.monitor.y).round(),
        },
        scale: target.scale,
    }
}

pub(super) fn preview_paint(painted: Option<PaintedPreview>, next: PaintedPreview) -> PreviewPaint {
    let Some(current) = painted else {
        return PreviewPaint::Mount;
    };
    if current.monitor != next.monitor {
        return PreviewPaint::Mount;
    }
    if current.payload == next.payload {
        return PreviewPaint::Skip;
    }
    PreviewPaint::Publish
}

#[cfg(test)]
#[path = "drag_preview_tests.rs"]
mod tests;
