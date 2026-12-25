use super::{
    overlay_surface, overlay_surface_payload, transition_window, MonitorBounds,
    OverlayNotchGeometry, OverlayPlacement, OverlayPresentation, RecordingOverlayMode,
    SurfaceRequest, DOCK_DEPTH, DOCK_LENGTH, GRIP_ALONG, RESTING_SLIVER, SURFACE_INSET,
};
use crate::overlay::layout::{overlay_placement_for_mode, overlay_window_dimensions, OverlayFrame};
use crate::settings::{OverlayDockEdge, OverlayPosition};

const NOTCHED_MONITOR: MonitorBounds = MonitorBounds {
    height: 982.0,
    width: 1512.0,
    x: 0.0,
    y: 0.0,
};

const NOTCH: OverlayNotchGeometry = OverlayNotchGeometry {
    center_offset: 0.0,
    top_inset: 32.0,
    width: 196.0,
};

fn docked(dock_edge: OverlayDockEdge) -> OverlayPlacement {
    OverlayPlacement {
        dock_edge,
        dock_offset: 0.5,
        position: OverlayPosition::Edge,
    }
}

fn notification() -> OverlayPlacement {
    overlay_placement_for_mode(
        docked(OverlayDockEdge::Right),
        RecordingOverlayMode::Recording,
    )
}

fn request(
    mode: RecordingOverlayMode,
    placement: OverlayPlacement,
    notch: Option<OverlayNotchGeometry>,
) -> SurfaceRequest {
    SurfaceRequest {
        mode,
        monitor: NOTCHED_MONITOR,
        notch,
        placement,
    }
}

#[test]
fn transient_surface_keeps_the_notch_strip_and_starts_below_it() {
    let placement = notification();
    let surface = overlay_surface(request(
        RecordingOverlayMode::Recording,
        placement,
        Some(NOTCH),
    ));

    let (width, height) = overlay_window_dimensions(RecordingOverlayMode::Recording, placement);
    assert_eq!(surface.window.y, NOTCHED_MONITOR.y);
    assert_eq!(surface.window.height, height + NOTCH.top_inset);
    assert_eq!(surface.island.y, NOTCHED_MONITOR.y + NOTCH.top_inset + 4.0);
    assert_eq!(surface.island.width, width - 8.0);
}

#[test]
fn chat_and_transcription_windows_start_at_the_same_notch_edge() {
    let placement = notification();

    for mode in [RecordingOverlayMode::Recording, RecordingOverlayMode::Chat] {
        let request = request(mode, placement, Some(NOTCH));
        let surface = overlay_surface(request);
        let payload =
            overlay_surface_payload(request, surface.window).expect("surface should be visible");
        let notch = payload.notch.expect("notch geometry should be published");

        assert_eq!(surface.window.y, NOTCHED_MONITOR.y, "{mode:?}");
        assert_eq!(payload.window.y, NOTCHED_MONITOR.y, "{mode:?}");
        assert_eq!(payload.island.y, NOTCH.top_inset + 4.0, "{mode:?}");
        assert_eq!(notch.height, NOTCH.top_inset, "{mode:?}");
        assert_eq!(
            payload.window.x + notch.x + notch.width / 2.0,
            NOTCHED_MONITOR.x + NOTCHED_MONITOR.width / 2.0,
            "{mode:?}"
        );
    }
}

#[test]
fn transient_top_surfaces_outgrow_the_notch_they_hang_from() {
    for mode in [
        RecordingOverlayMode::Recording,
        RecordingOverlayMode::Panel,
        RecordingOverlayMode::Chat,
    ] {
        let surface = overlay_surface(request(mode, notification(), Some(NOTCH)));
        assert!(surface.island.width >= NOTCH.width, "{mode:?}");
    }
}

#[test]
fn notchless_screens_leave_top_surfaces_untouched() {
    let placement = notification();
    let surface = overlay_surface(request(RecordingOverlayMode::Recording, placement, None));

    let (_, height) = overlay_window_dimensions(RecordingOverlayMode::Recording, placement);
    assert_eq!(surface.window.height, height);
    assert_eq!(surface.island.y, NOTCHED_MONITOR.y + 4.0);
}

#[test]
fn transient_placement_recenters_on_an_offset_notch() {
    let offset_notch = OverlayNotchGeometry {
        center_offset: 8.0,
        ..NOTCH
    };
    let centered = overlay_surface(request(
        RecordingOverlayMode::Recording,
        notification(),
        Some(offset_notch),
    ));
    let top_dock = overlay_surface(request(
        RecordingOverlayMode::Compact,
        docked(OverlayDockEdge::Top),
        Some(offset_notch),
    ));
    let top_dock_without_notch = overlay_surface(request(
        RecordingOverlayMode::Compact,
        docked(OverlayDockEdge::Top),
        None,
    ));

    let unshifted = overlay_surface(request(
        RecordingOverlayMode::Recording,
        notification(),
        Some(NOTCH),
    ));
    assert_eq!(centered.window.x, unshifted.window.x + 8.0);
    assert_eq!(top_dock.window.x, top_dock_without_notch.window.x);
}

#[test]
fn surfaces_never_leave_the_monitor_or_their_window() {
    for edge in [
        OverlayDockEdge::Left,
        OverlayDockEdge::Right,
        OverlayDockEdge::Top,
        OverlayDockEdge::Bottom,
    ] {
        for mode in [
            RecordingOverlayMode::Compact,
            RecordingOverlayMode::Actions,
            RecordingOverlayMode::Recording,
            RecordingOverlayMode::Panel,
            RecordingOverlayMode::Chat,
        ] {
            let surface = overlay_surface(request(
                mode,
                overlay_placement_for_mode(docked(edge), mode),
                Some(OverlayNotchGeometry {
                    center_offset: 120.0,
                    ..NOTCH
                }),
            ));
            assert!(surface.window.x >= NOTCHED_MONITOR.x);
            assert!(
                surface.window.x + surface.window.width
                    <= NOTCHED_MONITOR.x + NOTCHED_MONITOR.width
            );
            let context = format!("{edge:?} {mode:?}");
            assert!(surface.island.x >= surface.window.x, "{context}");
            assert!(surface.island.y >= surface.window.y, "{context}");
            assert!(
                surface.island.x + surface.island.width <= surface.window.x + surface.window.width,
                "{context}"
            );
            assert!(
                surface.island.y + surface.island.height
                    <= surface.window.y + surface.window.height,
                "{context}"
            );
        }
    }
}

#[test]
fn chat_surface_shrinks_to_a_small_monitor() {
    let monitor = MonitorBounds {
        height: 480.0,
        width: 500.0,
        x: 80.0,
        y: 40.0,
    };
    let surface = overlay_surface(SurfaceRequest {
        mode: RecordingOverlayMode::Chat,
        monitor,
        notch: Some(NOTCH),
        placement: notification(),
    });

    assert_eq!(surface.window.width, monitor.width);
    assert_eq!(surface.window.height, monitor.height);
    assert_eq!(surface.window.x, monitor.x);
    assert_eq!(surface.window.y, monitor.y);
    assert!(surface.island.x >= monitor.x);
    assert!(surface.island.x + surface.island.width <= monitor.x + monitor.width);
}

#[test]
fn transition_window_covers_both_surfaces_without_leaving_the_monitor() {
    let side_dock = overlay_surface(request(
        RecordingOverlayMode::Compact,
        docked(OverlayDockEdge::Right),
        None,
    ));
    let transient = overlay_surface(request(RecordingOverlayMode::Chat, notification(), None));

    let union = transition_window(NOTCHED_MONITOR, [side_dock.window], transient.window);

    for frame in [side_dock.window, transient.window] {
        assert!(union.x <= frame.x);
        assert!(union.y <= frame.y);
        assert!(union.x + union.width >= frame.x + frame.width);
        assert!(union.y + union.height >= frame.y + frame.height);
    }
    assert!(union.x >= NOTCHED_MONITOR.x);
    assert!(union.x + union.width <= NOTCHED_MONITOR.x + NOTCHED_MONITOR.width);
}

#[test]
fn transition_window_of_one_frame_is_that_frame() {
    let target = OverlayFrame {
        height: 96.0,
        width: 334.0,
        x: 589.0,
        y: 0.0,
    };

    assert_eq!(transition_window(NOTCHED_MONITOR, [], target), target);
}

#[test]
fn payload_reports_window_local_geometry_and_screen_origin() {
    let placement = notification();
    let surface = overlay_surface(request(
        RecordingOverlayMode::Recording,
        placement,
        Some(NOTCH),
    ));
    let window = transition_window(NOTCHED_MONITOR, [], surface.window);

    let payload = overlay_surface_payload(
        request(RecordingOverlayMode::Recording, placement, Some(NOTCH)),
        window,
    )
    .expect("visible placement has a payload");

    assert_eq!(payload.anchor, OverlayDockEdge::Top);
    assert_eq!(payload.presentation, OverlayPresentation::Bar);
    assert_eq!(payload.island.x, surface.island.x - window.x);
    assert_eq!(payload.island.y, NOTCH.top_inset + 4.0);
    assert_eq!(payload.window.x, window.x);
    let notch = payload.notch.expect("notched screen reports a notch box");
    assert_eq!(notch.width, NOTCH.width);
    assert_eq!(notch.height, NOTCH.top_inset);
    assert_eq!(
        notch.x + notch.width / 2.0 + window.x,
        NOTCHED_MONITOR.x + NOTCHED_MONITOR.width / 2.0
    );
}

#[test]
fn island_stays_put_when_only_the_window_grows_for_a_transition() {
    let side_dock = docked(OverlayDockEdge::Right);
    let surface = overlay_surface(request(RecordingOverlayMode::Compact, side_dock, None));
    let transient = overlay_surface(request(RecordingOverlayMode::Chat, notification(), None));
    let union = transition_window(NOTCHED_MONITOR, [transient.window], surface.window);

    let compact = request(RecordingOverlayMode::Compact, side_dock, None);
    let settled =
        overlay_surface_payload(compact, surface.window).expect("docked placement has a payload");
    let during_transition =
        overlay_surface_payload(compact, union).expect("docked placement has a payload");

    assert_eq!(
        settled.island.x + settled.window.x,
        during_transition.island.x + during_transition.window.x
    );
    assert_eq!(
        settled.island.y + settled.window.y,
        during_transition.island.y + during_transition.window.y
    );
}

#[test]
fn disabled_placement_has_no_payload() {
    let hidden = OverlayPlacement {
        position: OverlayPosition::None,
        ..docked(OverlayDockEdge::Top)
    };
    let surface = overlay_surface(request(RecordingOverlayMode::Compact, hidden, None));

    assert!(overlay_surface_payload(
        request(RecordingOverlayMode::Compact, hidden, None),
        surface.window
    )
    .is_none());
}

#[path = "surface_dock_tests.rs"]
mod dock;

#[path = "surface_hover_tests.rs"]
mod hover;

/// The CSS box, the silhouette and the e2e fixture read their sizes from this file.
#[test]
fn resident_sizes_match_the_geometry_the_island_draws() {
    let shared: serde_json::Value = serde_json::from_str(include_str!(
        "../../../src/features/overlay-controls/outline/resident-geometry.json"
    ))
    .expect("resident-geometry.json parses");
    let length = |object: &str, side: &str| shared[object][side].as_f64().expect("a length");

    assert_eq!(length("restingSliver", "width"), RESTING_SLIVER.0);
    assert_eq!(length("restingSliver", "height"), RESTING_SLIVER.1);
    assert_eq!(length("dock", "length"), DOCK_LENGTH);
    assert_eq!(length("dock", "depth"), DOCK_DEPTH);
    assert_eq!(length("dock", "gripAlong"), GRIP_ALONG);
    assert_eq!(shared["surfaceInset"].as_f64(), Some(SURFACE_INSET));
}
