use super::{grab_along, held_placement, painted_preview, preview_paint, PreviewPaint, SnapTarget};
use crate::overlay::layout::{
    compute_overlay_geometry_for_size, MonitorBounds, OverlayFrame, OverlayPlacement,
};
use crate::settings::{OverlayDockEdge, OverlayPosition};

const MONITOR: MonitorBounds = MonitorBounds {
    height: 900.0,
    width: 1440.0,
    x: 0.0,
    y: 0.0,
};

const SECOND_MONITOR: MonitorBounds = MonitorBounds {
    height: 1080.0,
    width: 1920.0,
    x: 1440.0,
    y: -180.0,
};

fn target(monitor: MonitorBounds, edge: OverlayDockEdge, island: OverlayFrame) -> SnapTarget {
    SnapTarget {
        island,
        monitor,
        placement: OverlayPlacement {
            dock_edge: edge,
            dock_offset: 0.5,
            position: OverlayPosition::Edge,
        },
        scale: 1.0,
    }
}

fn right_dock(monitor: MonitorBounds, y: f64) -> SnapTarget {
    target(
        monitor,
        OverlayDockEdge::Right,
        OverlayFrame {
            height: 104.0,
            width: 32.0,
            x: monitor.x + monitor.width - 32.0,
            y,
        },
    )
}

#[test]
fn payload_is_monitor_local_and_pixel_snapped() {
    let painted = painted_preview(right_dock(SECOND_MONITOR, 219.6));

    assert_eq!(painted.monitor, SECOND_MONITOR);
    assert_eq!(painted.payload.anchor, OverlayDockEdge::Right);
    assert_eq!(painted.payload.x, 1888.0);
    assert_eq!(painted.payload.y, 400.0);
    assert_eq!(painted.payload.width, 32.0);
    assert_eq!(painted.payload.height, 104.0);
}

#[test]
fn first_sample_mounts_the_preview() {
    let painted = painted_preview(right_dock(MONITOR, 400.0));

    assert_eq!(preview_paint(None, painted), PreviewPaint::Mount);
}

#[test]
fn subpixel_pointer_travel_repaints_nothing() {
    let painted = painted_preview(right_dock(MONITOR, 400.1));
    let next = painted_preview(right_dock(MONITOR, 400.4));

    assert_eq!(preview_paint(Some(painted), next), PreviewPaint::Skip);
}

#[test]
fn sliding_along_the_same_edge_publishes_without_remounting() {
    let painted = painted_preview(right_dock(MONITOR, 400.0));
    let next = painted_preview(right_dock(MONITOR, 520.0));

    assert_eq!(preview_paint(Some(painted), next), PreviewPaint::Publish);
}

#[test]
fn a_new_edge_publishes_without_remounting() {
    let painted = painted_preview(right_dock(MONITOR, 400.0));
    let next = painted_preview(target(
        MONITOR,
        OverlayDockEdge::Top,
        OverlayFrame {
            height: 40.0,
            width: 128.0,
            x: 656.0,
            y: 0.0,
        },
    ));

    assert_eq!(preview_paint(Some(painted), next), PreviewPaint::Publish);
}

#[test]
fn crossing_screens_remounts_the_preview_over_the_new_monitor() {
    let painted = painted_preview(right_dock(MONITOR, 400.0));
    let next = painted_preview(right_dock(SECOND_MONITOR, 400.0));

    assert_eq!(preview_paint(Some(painted), next), PreviewPaint::Mount);
}

const RIGHT_DOCK: OverlayFrame = OverlayFrame {
    height: 200.0,
    width: 40.0,
    x: 1400.0,
    y: 332.0,
};

fn pointer_at(x: f64, y: f64) -> OverlayFrame {
    OverlayFrame {
        height: 0.0,
        width: 0.0,
        x,
        y,
    }
}

/// The right dock held by its grip, with the pointer now at `pointer`.
fn pulled_to(pointer: OverlayFrame) -> OverlayPlacement {
    let along = grab_along(
        OverlayDockEdge::Right,
        RIGHT_DOCK,
        pointer_at(1420.0, 362.0),
    );
    held_placement(MONITOR, pointer, along, OverlayDockEdge::Right)
}

#[test]
fn pulled_straight_off_its_edge_the_dock_previews_level_with_where_it_was() {
    let placement = pulled_to(pointer_at(1180.0, 362.0));
    let (_, y, _, _) = compute_overlay_geometry_for_size(MONITOR, placement, 40.0, 200.0);

    assert_eq!(placement.dock_edge, OverlayDockEdge::Right);
    assert!((y - RIGHT_DOCK.y).abs() < 0.001);
}

#[test]
fn pulled_to_another_edge_the_dock_unfolds_from_the_held_grip() {
    let placement = pulled_to(pointer_at(700.0, 60.0));
    let (x, _, _, _) = compute_overlay_geometry_for_size(MONITOR, placement, 200.0, 40.0);

    assert_eq!(placement.dock_edge, OverlayDockEdge::Top);
    assert!((x + 30.0 - 700.0).abs() < 0.001);
}

#[test]
fn a_dock_in_a_corner_stays_on_its_edge_when_only_picked_up() {
    let docked = OverlayFrame {
        y: 0.0,
        ..RIGHT_DOCK
    };
    // the grip sits nearer to the top edge than to its own
    let grip = pointer_at(1412.0, 22.0);
    let along = grab_along(OverlayDockEdge::Right, docked, grip);

    assert_eq!(
        held_placement(MONITOR, grip, along, OverlayDockEdge::Right).dock_edge,
        OverlayDockEdge::Right
    );
}
