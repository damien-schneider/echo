//! Fingers often leave the shortcut that started an action after the action did, and a held Shift turns Ctrl+C into Ctrl+Shift+C.

use std::time::{Duration, Instant};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum Modifier {
    Alt,
    Control,
    Shift,
    Super,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) struct HeldKey {
    pub(super) modifier: Modifier,
    /// A virtual key on Windows, a keycode on X11.
    pub(super) code: u16,
}

/// Longer than fingers take to leave a shortcut; past it they rest there on purpose.
#[cfg(any(target_os = "windows", target_os = "linux"))]
const PATIENCE: Duration = Duration::from_millis(300);
const LOOK_AGAIN_AFTER: Duration = Duration::from_millis(10);

/// Modifiers that would still change the next shortcut once the fingers had their time to leave.
#[cfg(any(target_os = "windows", target_os = "linux"))]
pub(super) fn lingering_besides(used: Option<Modifier>) -> Vec<HeldKey> {
    still_held_after(PATIENCE, || {
        platform::modifiers_down()
            .into_iter()
            .filter(|key| Some(key.modifier) != used)
            .collect()
    })
}

/// Looks before it waits, so a paste with nothing held goes out at once.
fn still_held_after(patience: Duration, held: impl Fn() -> Vec<HeldKey>) -> Vec<HeldKey> {
    let started = Instant::now();
    loop {
        let keys = held();
        if keys.is_empty() || started.elapsed() >= patience {
            return keys;
        }
        std::thread::sleep(LOOK_AGAIN_AFTER);
    }
}

/// `down` has one bit per keycode, and `mapping` lists the keycodes of the eight X11 modifiers in turn.
#[cfg(any(target_os = "linux", test))]
fn modifiers_among(down: &[u8; 32], mapping: &[u8], keys_per_modifier: usize) -> Vec<HeldKey> {
    const X11_ORDER: [Option<Modifier>; 8] = [
        Some(Modifier::Shift),
        None,
        Some(Modifier::Control),
        Some(Modifier::Alt),
        None,
        None,
        Some(Modifier::Super),
        None,
    ];
    let is_down = |code: u8| down[usize::from(code / 8)] & (1 << (code % 8)) != 0;
    mapping
        .chunks(keys_per_modifier.max(1))
        .zip(X11_ORDER)
        .filter_map(|(codes, modifier)| Some((codes, modifier?)))
        .flat_map(|(codes, modifier)| codes.iter().map(move |code| (*code, modifier)))
        .filter(|(code, _)| *code != 0 && is_down(*code))
        .map(|(code, modifier)| HeldKey {
            modifier,
            code: code.into(),
        })
        .collect()
}

#[cfg(target_os = "windows")]
mod platform {
    use windows::Win32::UI::Input::KeyboardAndMouse::{
        GetAsyncKeyState, VK_LCONTROL, VK_LMENU, VK_LSHIFT, VK_LWIN, VK_RCONTROL, VK_RMENU,
        VK_RSHIFT, VK_RWIN,
    };

    use super::{HeldKey, Modifier};

    pub(super) fn modifiers_down() -> Vec<HeldKey> {
        [
            (VK_LSHIFT, Modifier::Shift),
            (VK_RSHIFT, Modifier::Shift),
            (VK_LCONTROL, Modifier::Control),
            (VK_RCONTROL, Modifier::Control),
            (VK_LMENU, Modifier::Alt),
            (VK_RMENU, Modifier::Alt),
            (VK_LWIN, Modifier::Super),
            (VK_RWIN, Modifier::Super),
        ]
        .into_iter()
        // The sign bit says the key is down now
        .filter(|(key, _)| unsafe { GetAsyncKeyState(i32::from(key.0)) } < 0)
        .map(|(key, modifier)| HeldKey {
            modifier,
            code: key.0,
        })
        .collect()
    }
}

#[cfg(target_os = "linux")]
mod platform {
    use anyhow::Result;
    use x11rb::protocol::xproto::ConnectionExt;

    use super::{modifiers_among, HeldKey};

    pub(super) fn modifiers_down() -> Vec<HeldKey> {
        read().unwrap_or_else(|error| {
            log::debug!("X11 does not say which keys are held: {error:#}");
            Vec::new()
        })
    }

    fn read() -> Result<Vec<HeldKey>> {
        let (connection, _) = x11rb::connect(None)?;
        let down = connection.query_keymap()?.reply()?.keys;
        let mapping = connection.get_modifier_mapping()?.reply()?;
        Ok(modifiers_among(
            &down,
            &mapping.keycodes,
            mapping.keycodes_per_modifier().into(),
        ))
    }
}

#[cfg(test)]
mod tests {
    use std::cell::Cell;
    use std::time::Duration;

    use super::{modifiers_among, still_held_after, HeldKey, Modifier};

    const LEFT_SHIFT: HeldKey = HeldKey {
        modifier: Modifier::Shift,
        code: 50,
    };

    #[test]
    fn a_paste_with_nothing_held_looks_once_and_never_waits() {
        let looks = Cell::new(0);
        let held = still_held_after(Duration::from_secs(5), || {
            looks.set(looks.get() + 1);
            Vec::new()
        });

        assert!(held.is_empty());
        assert_eq!(looks.get(), 1);
    }

    #[test]
    fn a_shift_let_go_in_time_needs_no_release() {
        let looks = Cell::new(0);
        let held = still_held_after(Duration::from_secs(5), || {
            looks.set(looks.get() + 1);
            if looks.get() < 3 {
                vec![LEFT_SHIFT]
            } else {
                Vec::new()
            }
        });

        assert!(held.is_empty());
        assert_eq!(looks.get(), 3);
    }

    #[test]
    fn a_shift_that_stays_down_is_named_for_release() {
        let held = still_held_after(Duration::ZERO, || vec![LEFT_SHIFT]);
        assert_eq!(held, [LEFT_SHIFT]);
    }

    /// The layout of a common PC keyboard: Shift 50 and 62, Caps 66, Control 37, Alt 64, Num 77, Super 133.
    #[test]
    fn x11_tells_the_held_modifiers_from_the_locks_and_the_other_keys() {
        #[rustfmt::skip]
        let mapping = [
            50, 62,
            66, 0,
            37, 105,
            64, 0,
            77, 0,
            0, 0,
            133, 134,
            92, 0,
        ];
        let mut down = [0; 32];
        for code in [62_u8, 37, 77, 10] {
            down[usize::from(code / 8)] |= 1 << (code % 8);
        }

        let held = modifiers_among(&down, &mapping, 2);

        let named: Vec<_> = held.iter().map(|key| (key.modifier, key.code)).collect();
        assert_eq!(named, [(Modifier::Shift, 62), (Modifier::Control, 37)]);
    }
}
