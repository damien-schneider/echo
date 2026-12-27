use super::{input_region, is_same_origin, InputRegion};
use crate::overlay::surface::{OverlayBoxPayload, OverlayOriginPayload};

const WINDOW: (f64, f64) = (600.0, 124.0);

const fn island(x: f64, y: f64, width: f64, height: f64) -> OverlayBoxPayload {
    OverlayBoxPayload {
        height,
        width,
        x,
        y,
    }
}

const fn region(left: i32, top: i32, right: i32, bottom: i32) -> Option<InputRegion> {
    Some(InputRegion {
        bottom,
        left,
        right,
        top,
    })
}

#[test]
fn clicks_land_on_the_island_and_not_beside_it() {
    assert_eq!(
        input_region(island(140.0, 0.0, 320.0, 56.0), WINDOW, 1.0),
        region(140, 0, 460, 56)
    );
}

#[test]
fn a_scaled_screen_counts_in_its_own_pixels() {
    assert_eq!(
        input_region(island(140.0, 4.0, 320.0, 56.0), WINDOW, 1.5),
        region(210, 6, 690, 90)
    );
}

/// Windows clips the drawing to the region too, so a rounded-in edge would shave the island.
#[test]
fn a_fraction_of_a_pixel_goes_to_the_island() {
    assert_eq!(
        input_region(island(140.3, 0.0, 320.1, 55.2), WINDOW, 1.25),
        region(175, 0, 576, 69)
    );
}

#[test]
fn an_island_reaching_past_the_window_is_cut_at_its_edge() {
    assert_eq!(
        input_region(island(-10.0, -4.0, 700.0, 200.0), WINDOW, 1.0),
        region(0, 0, 600, 124)
    );
}

/// An empty region would leave an island nobody can click or see.
#[test]
fn an_island_outside_the_window_or_without_a_size_leaves_the_whole_window() {
    for lost in [
        island(700.0, 0.0, 320.0, 56.0),
        island(140.0, 0.0, 0.0, 56.0),
        island(-400.0, 0.0, 320.0, 56.0),
    ] {
        assert_eq!(input_region(lost, WINDOW, 1.0), None, "{lost:?}");
    }
}

#[test]
fn a_box_measured_before_the_window_moved_is_out_of_date() {
    let shown = OverlayOriginPayload { x: 420.0, y: 0.0 };
    assert!(is_same_origin(shown, shown));
    assert!(!is_same_origin(
        shown,
        OverlayOriginPayload { x: 400.0, y: 0.0 }
    ));
    assert!(!is_same_origin(
        shown,
        OverlayOriginPayload { x: 420.0, y: 25.0 }
    ));
}

/// JSON may give the page's number back one last digit off.
#[test]
fn a_rounding_error_does_not_outdate_a_box() {
    assert!(is_same_origin(
        OverlayOriginPayload {
            x: 1_706.666_666_666_666_7,
            y: 0.0
        },
        OverlayOriginPayload {
            x: 1_706.666_666_666_666_5,
            y: 0.0
        }
    ));
}
