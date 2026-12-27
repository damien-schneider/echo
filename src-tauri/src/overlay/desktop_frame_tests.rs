use super::{frame_operations, DesktopFrame, FrameOperation};
use crate::overlay::layout::{compute_overlay_geometry_for_size, OverlayFrame, OverlayPlacement};
use crate::overlay::monitor::logical_bounds;
use crate::settings::{OverlayDockEdge, OverlayPosition};

/// A screen as Windows lists it: physical pixels, and the scale the user picked for it.
struct Screen {
    position: (i32, i32),
    scale: f64,
    size: (u32, u32),
}

const LAPTOP_AT_150: Screen = Screen {
    position: (0, 0),
    scale: 1.5,
    size: (2880, 1800),
};

/// Pixels a 200 by 40 island covers in the middle of one edge: left, top, right, bottom.
fn docked_pixels(screen: &Screen, dock_edge: OverlayDockEdge) -> (f64, f64, f64, f64) {
    let bounds = logical_bounds(screen.position.into(), screen.size.into(), screen.scale);
    let placement = OverlayPlacement {
        dock_edge,
        dock_offset: 0.5,
        position: OverlayPosition::Edge,
    };
    let (x, y, width, height) = compute_overlay_geometry_for_size(bounds, placement, 200.0, 40.0);
    let logical = OverlayFrame {
        height,
        width,
        x,
        y,
    };
    let frame = DesktopFrame::in_units(logical, screen.scale).frame;
    (
        frame.x,
        frame.y,
        frame.x + frame.width,
        frame.y + frame.height,
    )
}

#[test]
fn one_scaled_screen_keeps_the_island_centred_and_at_its_size() {
    assert_eq!(
        docked_pixels(&LAPTOP_AT_150, OverlayDockEdge::Top),
        (1290.0, 0.0, 1590.0, 60.0)
    );
}

#[test]
fn a_second_screen_of_the_same_scale_gets_the_island_on_its_own_edge() {
    let second = Screen {
        position: (2880, 0),
        ..LAPTOP_AT_150
    };

    assert_eq!(
        docked_pixels(&second, OverlayDockEdge::Right),
        (5460.0, 870.0, 5760.0, 930.0)
    );
}

#[test]
fn a_plain_screen_right_of_a_scaled_one_gets_the_island_on_its_own_edges() {
    let plain = Screen {
        position: (2880, 0),
        scale: 1.0,
        size: (1920, 1080),
    };

    assert_eq!(
        docked_pixels(&plain, OverlayDockEdge::Left),
        (2880.0, 520.0, 3080.0, 560.0)
    );
    assert_eq!(
        docked_pixels(&plain, OverlayDockEdge::Right),
        (4600.0, 520.0, 4800.0, 560.0)
    );
}

#[test]
fn a_scaled_screen_right_of_a_plain_one_gets_the_island_on_its_own_edges() {
    let scaled = Screen {
        position: (1920, 0),
        ..LAPTOP_AT_150
    };

    assert_eq!(
        docked_pixels(&scaled, OverlayDockEdge::Left),
        (1920.0, 870.0, 2220.0, 930.0)
    );
    assert_eq!(
        docked_pixels(&scaled, OverlayDockEdge::Bottom),
        (3210.0, 1740.0, 3510.0, 1800.0)
    );
}

#[test]
fn a_screen_left_of_and_above_the_main_one_keeps_its_negative_corner() {
    let above_left = Screen {
        position: (-2880, -600),
        ..LAPTOP_AT_150
    };

    assert_eq!(
        docked_pixels(&above_left, OverlayDockEdge::Top),
        (-1590.0, -600.0, -1290.0, -540.0)
    );
}

fn window(width: f64, height: f64, unit: f64) -> DesktopFrame {
    let logical = OverlayFrame {
        height,
        width,
        x: 10.0,
        y: 20.0,
    };
    DesktopFrame::in_units(logical, unit)
}

#[test]
fn the_window_moves_before_it_grows_and_shrinks_before_it_moves() {
    let island = window(154.0, 48.0, 1.0);
    let chat = window(680.0, 620.0, 1.0);

    assert_eq!(
        frame_operations(island, chat),
        vec![FrameOperation::Move, FrameOperation::Resize]
    );
    assert_eq!(
        frame_operations(chat, island),
        vec![FrameOperation::Resize, FrameOperation::Move]
    );
}

/// Windows resizes a window the moment it lands on a screen of another scale, whichever step lands it there.
#[test]
fn a_change_of_scale_ends_on_the_target_frame_again() {
    let operations = frame_operations(window(680.0, 620.0, 1.0), window(154.0, 48.0, 1.5));

    assert_eq!(
        operations,
        vec![
            FrameOperation::Move,
            FrameOperation::Resize,
            FrameOperation::Move,
            FrameOperation::Resize,
        ]
    );
}

#[test]
fn a_grip_sits_further_from_the_corner_on_a_scaled_screen() {
    assert_eq!(
        window(154.0, 48.0, 1.5).offset_to((20.0, 16.0)),
        (30.0, 24.0)
    );
}
