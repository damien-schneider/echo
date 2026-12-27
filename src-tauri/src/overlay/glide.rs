use super::desktop_frame::{apply_desktop_frame, move_window, resize_window, DesktopFrame};
use log::debug;
use std::sync::Mutex;
use std::thread;
use std::time::{Duration, Instant};
use tauri::WebviewWindow;

/// ω² of a critically damped spring — lands in about a quarter second and never overshoots the screen edge.
const GLIDE_STIFFNESS: f64 = 500.0;
const GLIDE_TICK: Duration = Duration::from_millis(8);
/// A late tick integrates in slices; one long step would fling the window past its dock.
const GLIDE_SLICE: f64 = 1.0 / 240.0;
const GLIDE_REST_DISTANCE: f64 = 0.5;
const GLIDE_REST_SPEED: f64 = 20.0;
/// A stalled main thread must not leave the island hanging mid-air.
const GLIDE_TIMEOUT: Duration = Duration::from_secs(1);

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct GlidePoint {
    pub(super) x: f64,
    pub(super) y: f64,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub(super) struct GlideMotion {
    pub(super) position: GlidePoint,
    pub(super) velocity: GlidePoint,
}

pub(super) type OnLand = Box<dyn FnOnce() + Send>;

enum GlideSlot {
    Idle,
    Armed {
        held_grip: GlidePoint,
        on_land: OnLand,
    },
    Running {
        generation: u64,
        on_land: OnLand,
        target: DesktopFrame,
    },
}

struct GlideState {
    generation: u64,
    slot: GlideSlot,
}

static GLIDE: Mutex<GlideState> = Mutex::new(GlideState {
    generation: 0,
    slot: GlideSlot::Idle,
});

enum FrameRoute {
    Apply,
    Launch { generation: u64, start: GlidePoint },
    Retarget,
}

enum Arrival {
    Landed(OnLand),
    Retargeted,
    Stopped,
}

fn with_glide<T>(update: impl FnOnce(&mut GlideState) -> T) -> T {
    match GLIDE.lock() {
        Ok(mut state) => update(&mut state),
        Err(poisoned) => update(&mut poisoned.into_inner()),
    }
}

fn origin(placed: DesktopFrame) -> GlidePoint {
    GlidePoint {
        x: placed.frame.x,
        y: placed.frame.y,
    }
}

/// A new edge reshapes the window; its grip still reappears exactly where the old one was let go.
pub(super) fn glide_start(held_grip: GlidePoint, landing_grip: (f64, f64)) -> GlidePoint {
    GlidePoint {
        x: held_grip.x - landing_grip.0,
        y: held_grip.y - landing_grip.1,
    }
}

fn axis_step(position: f64, velocity: f64, target: f64, slice: f64) -> (f64, f64) {
    let damping = 2.0 * GLIDE_STIFFNESS.sqrt();
    let acceleration = GLIDE_STIFFNESS * (target - position) - damping * velocity;
    let next_velocity = velocity + acceleration * slice;
    (position + next_velocity * slice, next_velocity)
}

pub(super) fn advance(motion: GlideMotion, target: GlidePoint, elapsed: f64) -> GlideMotion {
    let mut remaining = elapsed.max(0.0);
    let mut next = motion;
    while remaining > 0.0 {
        let slice = remaining.min(GLIDE_SLICE);
        let (x, velocity_x) = axis_step(next.position.x, next.velocity.x, target.x, slice);
        let (y, velocity_y) = axis_step(next.position.y, next.velocity.y, target.y, slice);
        next = GlideMotion {
            position: GlidePoint { x, y },
            velocity: GlidePoint {
                x: velocity_x,
                y: velocity_y,
            },
        };
        remaining -= slice;
    }
    next
}

pub(super) fn is_at_rest(motion: GlideMotion, target: GlidePoint) -> bool {
    let distance = (target.x - motion.position.x).hypot(target.y - motion.position.y);
    let speed = motion.velocity.x.hypot(motion.velocity.y);
    distance < GLIDE_REST_DISTANCE && speed < GLIDE_REST_SPEED
}

/// The next HUD frame glides out of where the grip was let go; `on_land` runs once the window arrives.
pub(super) fn arm(held_grip: GlidePoint, on_land: OnLand) {
    with_glide(|state| state.slot = GlideSlot::Armed { held_grip, on_land });
}

/// No render launched the glide, so the island has already arrived wherever it is.
pub(super) fn disarm() {
    let unlaunched =
        with_glide(
            |state| match std::mem::replace(&mut state.slot, GlideSlot::Idle) {
                GlideSlot::Armed { on_land, .. } => Some(on_land),
                other => {
                    state.slot = other;
                    None
                }
            },
        );
    if let Some(on_land) = unlaunched {
        on_land();
    }
}

/// A fresh grab hands the window back to the pointer.
pub(super) fn stop() {
    with_glide(|state| {
        state.generation = state.generation.wrapping_add(1);
        state.slot = GlideSlot::Idle;
    });
}

fn route(target: DesktopFrame, landing_grip: (f64, f64)) -> FrameRoute {
    with_glide(
        |state| match std::mem::replace(&mut state.slot, GlideSlot::Idle) {
            GlideSlot::Idle => FrameRoute::Apply,
            GlideSlot::Armed { held_grip, on_land } => {
                state.generation = state.generation.wrapping_add(1);
                state.slot = GlideSlot::Running {
                    generation: state.generation,
                    on_land,
                    target,
                };
                FrameRoute::Launch {
                    generation: state.generation,
                    start: glide_start(held_grip, target.offset_to(landing_grip)),
                }
            }
            GlideSlot::Running {
                generation,
                on_land,
                ..
            } => {
                state.slot = GlideSlot::Running {
                    generation,
                    on_land,
                    target,
                };
                FrameRoute::Retarget
            }
        },
    )
}

/// Mid-glide frames only move the destination — the window keeps flying toward it.
pub(super) fn place_hud(
    window: &WebviewWindow,
    target: DesktopFrame,
    landing_grip: (f64, f64),
) -> Result<(), String> {
    match route(target, landing_grip) {
        FrameRoute::Apply => apply_desktop_frame(window, target),
        FrameRoute::Launch { generation, start } => {
            apply_desktop_frame(window, target.at(start.x, start.y))?;
            let window = window.clone();
            thread::spawn(move || glide(&window, generation, start));
            Ok(())
        }
        FrameRoute::Retarget => resize_window(window, target),
    }
}

/// Windows resizes a window that crosses onto a screen of another scale, so its size is set again on arrival.
fn land(window: &WebviewWindow, target: DesktopFrame) -> Result<(), String> {
    if cfg!(target_os = "windows") {
        return apply_desktop_frame(window, target);
    }
    move_window(window, target)
}

fn running_target(generation: u64) -> Option<DesktopFrame> {
    with_glide(|state| match state.slot {
        GlideSlot::Running {
            generation: running,
            target,
            ..
        } if running == generation => Some(target),
        _ => None,
    })
}

/// A retarget can slip in between the last step and here — only an unchanged target ends the glide.
fn arrive(generation: u64, landed: GlidePoint) -> Arrival {
    with_glide(
        |state| match std::mem::replace(&mut state.slot, GlideSlot::Idle) {
            GlideSlot::Running {
                generation: running,
                on_land,
                target,
            } if running == generation => {
                if origin(target) == landed {
                    return Arrival::Landed(on_land);
                }
                state.slot = GlideSlot::Running {
                    generation: running,
                    on_land,
                    target,
                };
                Arrival::Retargeted
            }
            other => {
                state.slot = other;
                Arrival::Stopped
            }
        },
    )
}

fn glide(window: &WebviewWindow, generation: u64, start: GlidePoint) {
    let began = Instant::now();
    let mut last = began;
    let mut motion = GlideMotion {
        position: start,
        velocity: GlidePoint { x: 0.0, y: 0.0 },
    };
    loop {
        thread::sleep(GLIDE_TICK);
        let Some(target) = running_target(generation) else {
            return;
        };
        let now = Instant::now();
        let dock = origin(target);
        motion = advance(motion, dock, now.duration_since(last).as_secs_f64());
        last = now;
        let lands = is_at_rest(motion, dock) || now.duration_since(began) >= GLIDE_TIMEOUT;
        let moved = if lands {
            land(window, target)
        } else {
            move_window(window, target.at(motion.position.x, motion.position.y))
        };
        if let Err(error) = moved {
            debug!("[Overlay] Failed to glide the HUD: {error}");
        }
        if !lands {
            continue;
        }
        match arrive(generation, dock) {
            Arrival::Landed(on_land) => return on_land(),
            Arrival::Retargeted => {}
            Arrival::Stopped => return,
        }
    }
}

#[cfg(test)]
#[path = "glide_tests.rs"]
mod tests;
