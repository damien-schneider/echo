use super::*;

const MONITOR: MonitorBounds = MonitorBounds {
    x: 0.0,
    y: 0.0,
    width: 1920.0,
    height: 1080.0,
};

fn placement(
    position: OverlayPosition,
    dock_edge: OverlayDockEdge,
    dock_offset: f64,
) -> OverlayPlacement {
    OverlayPlacement {
        position,
        dock_edge,
        dock_offset,
    }
}

fn edge_placement(dock_edge: OverlayDockEdge, dock_offset: f64) -> OverlayPlacement {
    placement(OverlayPosition::Edge, dock_edge, dock_offset)
}

fn assert_inside(monitor: MonitorBounds, frame: (f64, f64, f64, f64)) {
    let (x, y, width, height) = frame;
    assert!(x >= monitor.x);
    assert!(y >= monitor.y);
    assert!(x + width <= monitor.x + monitor.width);
    assert!(y + height <= monitor.y + monitor.height);
}

fn top() -> OverlayPlacement {
    edge_placement(OverlayDockEdge::Top, 0.5)
}

#[test]
fn transient_windows_fit_the_widest_design_states() {
    // live words: a 560 × 112 body with 12px shoulders, inside the 4px insets
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Recording, top()),
        (600.0, 124.0)
    );
    // text not placed: a 516 × 150 panel with 12px shoulders
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Panel, top()),
        (560.0, 180.0)
    );
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Transcript, top()),
        overlay_window_dimensions(RecordingOverlayMode::Panel, top())
    );
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Chat, top()),
        (CHAT_OVERLAY_WIDTH, CHAT_OVERLAY_HEIGHT)
    );
}

#[test]
fn opened_top_dock_window_holds_the_hanging_toolbar_and_one_inset() {
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Actions, top()),
        (208.0, 44.0)
    );
}

#[cfg(target_os = "macos")]
#[test]
fn side_resident_modes_share_a_vertical_actions_window() {
    let placement = edge_placement(OverlayDockEdge::Right, 0.5);
    let (width, height) = overlay_window_dimensions(RecordingOverlayMode::Actions, placement);
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Compact, placement),
        (width, height)
    );
    assert_eq!((width, height), (44.0, 208.0));
}

#[cfg(target_os = "macos")]
#[test]
fn resting_top_window_already_fits_the_opened_toolbar() {
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Compact, top()),
        overlay_window_dimensions(RecordingOverlayMode::Actions, top())
    );
}

#[cfg(not(target_os = "macos"))]
#[test]
fn side_compact_window_contains_the_vertical_actions() {
    let side = edge_placement(OverlayDockEdge::Right, 0.5);
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Compact, side),
        overlay_window_dimensions(RecordingOverlayMode::Actions, side)
    );
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Compact, side),
        (44.0, 208.0)
    );
    assert_eq!(
        overlay_window_dimensions(RecordingOverlayMode::Compact, top()),
        (80.0, 12.0)
    );
}

#[test]
fn wayland_anchor_honors_all_resolved_edges() {
    assert_eq!(
        wayland_anchor_edges(edge_placement(OverlayDockEdge::Right, 0.5)),
        (false, false, false, true)
    );
    assert_eq!(
        wayland_anchor_edges(edge_placement(OverlayDockEdge::Left, 0.5)),
        (false, false, true, false)
    );
    assert_eq!(
        wayland_anchor_edges(edge_placement(OverlayDockEdge::Bottom, 0.5)),
        (false, true, false, false)
    );
    assert_eq!(
        wayland_anchor_edges(edge_placement(OverlayDockEdge::Top, 0.5)),
        (true, false, false, false)
    );
}

#[test]
fn explicit_disabled_position_keeps_resident_window_hidden() {
    assert!(!overlay_initially_visible(OverlayPosition::None));
    assert!(overlay_initially_visible(OverlayPosition::Edge));
}

#[test]
fn only_chat_can_accept_keyboard_focus() {
    assert!(!overlay_mode_accepts_keyboard(
        RecordingOverlayMode::Compact
    ));
    assert!(!overlay_mode_accepts_keyboard(
        RecordingOverlayMode::Actions
    ));
    assert!(!overlay_mode_accepts_keyboard(
        RecordingOverlayMode::Recording
    ));
    assert!(!overlay_mode_accepts_keyboard(RecordingOverlayMode::Panel));
    assert!(overlay_mode_accepts_keyboard(RecordingOverlayMode::Chat));
}

#[test]
fn resolved_anchor_follows_the_dock_edge_and_hides_at_the_top() {
    assert_eq!(
        edge_placement(OverlayDockEdge::Left, 0.25).resolved_anchor(),
        OverlayDockEdge::Left
    );
    assert_eq!(
        edge_placement(OverlayDockEdge::Bottom, 0.75).resolved_anchor(),
        OverlayDockEdge::Bottom
    );
    assert_eq!(
        placement(OverlayPosition::None, OverlayDockEdge::Right, 0.5).resolved_anchor(),
        OverlayDockEdge::Top
    );
}

#[test]
fn default_geometry_is_right_centered() {
    let (x, y, width, height) = compute_overlay_geometry(
        MONITOR,
        edge_placement(OverlayDockEdge::Right, 0.5),
        RecordingOverlayMode::Compact,
    );
    assert_eq!(x, MONITOR.width - width);
    assert_eq!(y, (MONITOR.height - height) / 2.0);
}

#[test]
fn every_edge_clamps_zero_center_and_one_offsets() {
    for edge in [
        OverlayDockEdge::Left,
        OverlayDockEdge::Right,
        OverlayDockEdge::Top,
        OverlayDockEdge::Bottom,
    ] {
        for offset in [0.0, 0.5, 1.0] {
            let frame = compute_overlay_geometry(
                MONITOR,
                edge_placement(edge, offset),
                RecordingOverlayMode::Recording,
            );
            assert_inside(MONITOR, frame);
            let (x, y, width, height) = frame;
            match edge {
                OverlayDockEdge::Left => assert_eq!(x, MONITOR.x),
                OverlayDockEdge::Right => {
                    assert_eq!(x + width, MONITOR.x + MONITOR.width)
                }
                OverlayDockEdge::Top => assert_eq!(y, MONITOR.y),
                OverlayDockEdge::Bottom => {
                    assert_eq!(y + height, MONITOR.y + MONITOR.height)
                }
            }
        }
    }
}

#[test]
fn every_native_mode_stays_inside_negative_coordinate_monitor() {
    let monitor = MonitorBounds {
        x: -2560.0,
        y: -320.0,
        width: 2560.0,
        height: 1440.0,
    };
    for mode in [
        RecordingOverlayMode::Compact,
        RecordingOverlayMode::Actions,
        RecordingOverlayMode::Recording,
        RecordingOverlayMode::Panel,
        RecordingOverlayMode::Chat,
    ] {
        for edge in [
            OverlayDockEdge::Left,
            OverlayDockEdge::Right,
            OverlayDockEdge::Top,
            OverlayDockEdge::Bottom,
        ] {
            for offset in [0.0, 0.5, 1.0] {
                assert_inside(
                    monitor,
                    compute_overlay_geometry(monitor, edge_placement(edge, offset), mode),
                );
            }
        }
    }
}

#[test]
fn nearest_edge_uses_deterministic_tie_order() {
    let square = MonitorBounds {
        x: 0.0,
        y: 0.0,
        width: 100.0,
        height: 100.0,
    };
    assert_eq!(
        dock_location_from_frame(
            square,
            OverlayFrame {
                x: 50.0,
                y: 50.0,
                width: 0.0,
                height: 0.0,
            }
        ),
        (OverlayDockEdge::Right, 0.5)
    );
    assert_eq!(
        dock_location_from_frame(
            square,
            OverlayFrame {
                x: 0.0,
                y: 20.0,
                width: 10.0,
                height: 20.0,
            }
        ),
        (OverlayDockEdge::Left, 0.3)
    );
    assert_eq!(
        dock_location_from_frame(
            square,
            OverlayFrame {
                x: 70.0,
                y: 90.0,
                width: 20.0,
                height: 10.0,
            }
        ),
        (OverlayDockEdge::Bottom, 0.8)
    );
}

#[test]
fn preferred_edge_prevents_corner_flicker_until_the_next_edge_is_clear() {
    let square = MonitorBounds {
        x: 0.0,
        y: 0.0,
        width: 100.0,
        height: 100.0,
    };
    let near_bottom_right = OverlayFrame {
        x: 78.0,
        y: 80.0,
        width: 10.0,
        height: 10.0,
    };
    assert_eq!(
        dock_location_from_frame(square, near_bottom_right).0,
        OverlayDockEdge::Bottom
    );
    assert_eq!(
        dock_location_from_frame_with_hysteresis(
            square,
            near_bottom_right,
            Some(OverlayDockEdge::Right),
            10.0,
        )
        .0,
        OverlayDockEdge::Right
    );

    let clearly_bottom = OverlayFrame {
        x: 70.0,
        y: 94.0,
        width: 10.0,
        height: 10.0,
    };
    assert_eq!(
        dock_location_from_frame_with_hysteresis(
            square,
            clearly_bottom,
            Some(OverlayDockEdge::Right),
            10.0,
        )
        .0,
        OverlayDockEdge::Bottom
    );
}

#[test]
fn nearest_edge_offset_is_clamped_for_offscreen_frames() {
    let (edge, offset) = dock_location_from_frame(
        MONITOR,
        OverlayFrame {
            x: MONITOR.width,
            y: -500.0,
            width: 100.0,
            height: 100.0,
        },
    );
    assert_eq!(edge, OverlayDockEdge::Right);
    assert_eq!(offset, 0.0);
}

#[test]
fn each_window_only_parses_the_modes_it_owns() {
    assert_eq!(parse_hud_mode("compact"), Ok(RecordingOverlayMode::Compact));
    assert_eq!(parse_hud_mode("actions"), Ok(RecordingOverlayMode::Actions));
    assert_eq!(
        parse_notification_mode("recording"),
        Ok(RecordingOverlayMode::Recording)
    );
    assert_eq!(
        parse_notification_mode("chat"),
        Ok(RecordingOverlayMode::Chat)
    );
    assert!(parse_hud_mode("recording").is_err());
    assert!(parse_notification_mode("compact").is_err());
    assert_eq!(
        parse_hud_mode("orbit"),
        Err("Unknown overlay mode: orbit".to_string())
    );
}

#[test]
fn only_a_top_anchored_hud_stands_down_for_the_notification() {
    let yielding = [edge_placement(OverlayDockEdge::Top, 0.5)];
    let standing = [
        edge_placement(OverlayDockEdge::Right, 0.5),
        edge_placement(OverlayDockEdge::Bottom, 0.5),
        edge_placement(OverlayDockEdge::Left, 0.5),
    ];

    assert!(yielding.into_iter().all(hud_yields_to_notification));
    assert!(!standing.into_iter().any(hud_yields_to_notification));
}

#[test]
fn chat_geometry_keeps_its_size_whatever_the_dock() {
    let (_, _, width, height) = compute_overlay_geometry(
        MONITOR,
        edge_placement(OverlayDockEdge::Right, 0.5),
        RecordingOverlayMode::Chat,
    );
    assert_eq!((width, height), (CHAT_OVERLAY_WIDTH, CHAT_OVERLAY_HEIGHT));
}

/// Only Rust opens it, and it never types — so it must not take the keyboard out from under the caret.
#[test]
fn the_transcript_surface_belongs_to_the_notification_and_stays_keyboard_free() {
    assert_eq!(
        parse_notification_mode("transcript"),
        Ok(RecordingOverlayMode::Transcript)
    );
    assert!(parse_hud_mode("transcript").is_err());
    assert!(!overlay_mode_accepts_keyboard(
        RecordingOverlayMode::Transcript
    ));
    assert!(!overlay_mode_is_resident(RecordingOverlayMode::Transcript));
}
