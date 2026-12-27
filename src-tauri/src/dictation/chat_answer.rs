//! An answer from the chat lands where the user was writing, like something they dictated there.

use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

use super::{deliver_seeing, landing_for, may_paste, Destination, Outgoing};
use crate::overlay;

/// The chat fades out before it gives the keyboard back.
const KEYBOARD_BACK_WITHIN: Duration = Duration::from_millis(1_500);
const LOOK_AGAIN_AFTER: Duration = Duration::from_millis(30);

/// Gives up at the deadline: the text then goes out as it can, and is offered when nothing takes it.
async fn wait_until(is_true: impl Fn() -> bool, within: Duration) -> bool {
    let started = Instant::now();
    while !is_true() {
        if started.elapsed() >= within {
            return false;
        }
        tokio::time::sleep(LOOK_AGAIN_AFTER).await;
    }
    true
}

fn echo_has_the_keyboard(app_handle: &AppHandle) -> bool {
    overlay::chat_surface_is_open()
        || app_handle
            .webview_windows()
            .values()
            .any(|window| window.is_focused().unwrap_or(false))
}

#[tauri::command]
pub(crate) async fn insert_chat_answer(app_handle: AppHandle, text: String) {
    let keyboard_is_back = || !echo_has_the_keyboard(&app_handle);
    if !wait_until(keyboard_is_back, KEYBOARD_BACK_WITHIN).await {
        log::warn!("Echo still has the keyboard while inserting a chat answer");
    }
    let outgoing = Outgoing::towards(Destination::Caret, text, &app_handle).await;
    let on_main = app_handle.clone();
    let scheduled = app_handle.run_on_main_thread(move || {
        let landing = landing_for(Destination::Caret, false, may_paste(&on_main));
        deliver_seeing(
            &on_main,
            Some(landing),
            outgoing,
            crate::caret::sight_focused_caret,
        );
    });
    if let Err(error) = scheduled {
        log::error!("Failed to insert a chat answer: {error:?}");
    }
}

#[cfg(test)]
mod tests {
    use super::wait_until;
    use std::cell::Cell;
    use std::time::Duration;

    #[tokio::test]
    async fn the_text_waits_for_the_chat_to_let_go_of_the_keyboard() {
        let looks = Cell::new(0);
        let is_back = || {
            looks.set(looks.get() + 1);
            looks.get() == 3
        };

        assert!(wait_until(is_back, Duration::from_secs(5)).await);
        assert_eq!(looks.get(), 3);
    }

    #[tokio::test]
    async fn a_keyboard_that_never_comes_back_holds_nothing_up() {
        assert!(!wait_until(|| false, Duration::ZERO).await);
    }
}
