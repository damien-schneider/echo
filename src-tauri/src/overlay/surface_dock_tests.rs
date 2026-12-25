use super::{docked, request, NOTCH, NOTCHED_MONITOR};
use crate::overlay::surface::{
    overlay_surface, overlay_surface_payload, OverlayPresentation, RecordingOverlayMode,
};
use crate::settings::OverlayDockEdge;

#[test]
fn top_dock_hangs_just_below_the_notch_strip() {
    let surface = overlay_surface(request(
        RecordingOverlayMode::Compact,
        docked(OverlayDockEdge::Top),
        Some(NOTCH),
    ));

    assert_eq!(surface.island.y, NOTCHED_MONITOR.y + NOTCH.top_inset);
    assert_eq!((surface.island.width, surface.island.height), (72.0, 8.0));
    assert!(surface.island.y + surface.island.height <= surface.window.y + surface.window.height);
}

#[test]
fn bottom_dock_rests_on_the_screen_edge() {
    let surface = overlay_surface(request(
        RecordingOverlayMode::Compact,
        docked(OverlayDockEdge::Bottom),
        None,
    ));

    assert_eq!(
        surface.island.y + surface.island.height,
        NOTCHED_MONITOR.y + NOTCHED_MONITOR.height
    );
    assert_eq!((surface.island.width, surface.island.height), (72.0, 8.0));
}

#[test]
fn the_opened_dock_grows_from_where_the_bar_rests() {
    for (edge, notch) in [
        (OverlayDockEdge::Bottom, None),
        (OverlayDockEdge::Top, Some(NOTCH)),
    ] {
        let resting = overlay_surface(request(RecordingOverlayMode::Compact, docked(edge), notch));
        let opened = overlay_surface(request(RecordingOverlayMode::Actions, docked(edge), notch));

        if edge == OverlayDockEdge::Bottom {
            assert_eq!(
                opened.island.y + opened.island.height,
                resting.island.y + resting.island.height
            );
        } else {
            assert_eq!(opened.island.y, resting.island.y);
        }
        assert!(opened.island.y >= opened.window.y, "{edge:?}");
        assert!(
            opened.island.y + opened.island.height <= opened.window.y + opened.window.height,
            "{edge:?}"
        );
    }
}

#[test]
fn bottom_dock_hangs_from_its_edge_whatever_the_notch() {
    let placement = docked(OverlayDockEdge::Bottom);
    let with_notch = overlay_surface(request(
        RecordingOverlayMode::Actions,
        placement,
        Some(NOTCH),
    ));
    let without_notch = overlay_surface(request(RecordingOverlayMode::Actions, placement, None));

    assert_eq!(with_notch, without_notch);
    assert_eq!(
        (with_notch.island.width, with_notch.island.height),
        (200.0, 40.0)
    );
    assert_eq!(
        with_notch.island.y + with_notch.island.height,
        NOTCHED_MONITOR.y + NOTCHED_MONITOR.height
    );
}

#[test]
fn side_docked_resident_hugs_the_screen_edge_at_one_fixed_size() {
    let placement = docked(OverlayDockEdge::Right);
    let compact = overlay_surface(request(RecordingOverlayMode::Compact, placement, None));
    let actions = overlay_surface(request(RecordingOverlayMode::Actions, placement, None));

    let screen_right = NOTCHED_MONITOR.x + NOTCHED_MONITOR.width;
    assert_eq!((compact.island.width, compact.island.height), (40.0, 200.0));
    assert_eq!(compact.island.x + compact.island.width, screen_right);
    assert_eq!(compact.island, actions.island);
}

#[test]
fn a_bottom_dock_is_presented_docked() {
    let request = request(
        RecordingOverlayMode::Actions,
        docked(OverlayDockEdge::Bottom),
        None,
    );
    let surface = overlay_surface(request);

    let payload = overlay_surface_payload(request, surface.window).expect("dock is visible");

    assert_eq!(payload.anchor, OverlayDockEdge::Bottom);
    assert_eq!(payload.presentation, OverlayPresentation::Docked);
}
