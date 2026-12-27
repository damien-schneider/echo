#[cfg(any(not(target_os = "macos"), test))]
mod held_modifiers;
#[cfg(not(target_os = "macos"))]
use held_modifiers::{HeldKey, Modifier};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Shortcut {
    Copy,
    Paste,
    /// Reaches older apps that ignore Ctrl+V.
    #[cfg(not(target_os = "macos"))]
    ShiftInsert,
}

/// macOS drops a posted keystroke from an app without Accessibility access, and still reports success.
#[cfg(target_os = "macos")]
pub(crate) fn is_permitted() -> bool {
    crate::macos_accessibility::is_trusted()
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn is_permitted() -> bool {
    true
}

/// GPU terminals (Ghostty, Alacritty, kitty) ignore ambient modifier flags, so the flag rides the key event.
#[cfg(target_os = "macos")]
pub(crate) fn send(shortcut: Shortcut) -> Result<(), String> {
    use core_graphics::event::{CGEvent, CGEventFlags, CGEventTapLocation, CGKeyCode};
    use core_graphics::event_source::{CGEventSource, CGEventSourceStateID};

    const COMMAND: CGKeyCode = 55;
    let key: CGKeyCode = match shortcut {
        Shortcut::Copy => 8,
        Shortcut::Paste => 9,
    };

    let source = CGEventSource::new(CGEventSourceStateID::HIDSystemState)
        .map_err(|()| "macOS refused an event source for the shortcut".to_string())?;
    let stroke = |code: CGKeyCode, down: bool, flags: CGEventFlags| -> Result<(), String> {
        let event = CGEvent::new_keyboard_event(source.clone(), code, down)
            .map_err(|()| format!("macOS refused a key event for code {code}"))?;
        event.set_flags(flags);
        event.post(CGEventTapLocation::HID);
        Ok(())
    };

    stroke(COMMAND, true, CGEventFlags::CGEventFlagCommand)?;
    stroke(key, true, CGEventFlags::CGEventFlagCommand)?;
    stroke(key, false, CGEventFlags::CGEventFlagCommand)?;
    stroke(COMMAND, false, CGEventFlags::CGEventFlagNull)
}

#[cfg(not(target_os = "macos"))]
pub(crate) fn send(shortcut: Shortcut) -> Result<(), String> {
    use enigo::{Direction, Key, Keyboard};

    #[cfg(target_os = "windows")]
    let (copy_key, paste_key) = (Key::Other(0x43), Key::Other(0x56));
    #[cfg(target_os = "linux")]
    let (copy_key, paste_key) = (Key::Unicode('c'), Key::Unicode('v'));
    let (modifier, used, key) = match shortcut {
        Shortcut::Copy => (Key::Control, Modifier::Control, copy_key),
        Shortcut::Paste => (Key::Control, Modifier::Control, paste_key),
        Shortcut::ShiftInsert => (Key::Shift, Modifier::Shift, Key::Insert),
    };

    let lingering = held_modifiers::lingering_besides(Some(used));
    let mut enigo = keyboard()?;
    enigo
        .key(modifier, Direction::Press)
        .map_err(|error| format!("Failed to press {modifier:?}: {error}"))?;
    // Only now, because Alt or Win let go on its own opens a menu
    let_go_of(&mut enigo, lingering);
    let clicked = enigo.key(key, Direction::Click);
    std::thread::sleep(std::time::Duration::from_millis(100));
    let released = enigo.key(modifier, Direction::Release);
    clicked.map_err(|error| format!("Failed to click the shortcut key: {error}"))?;
    released.map_err(|error| format!("Failed to release {modifier:?}: {error}"))?;
    Ok(())
}

/// Types on X11; macOS duplicates suffixes in terminals this way, and Wayland lets no app type into another.
#[cfg(target_os = "linux")]
pub(crate) fn type_text(text: &str) -> Result<(), String> {
    use enigo::Keyboard;

    let lingering = held_modifiers::lingering_besides(None);
    let mut enigo = keyboard()?;
    let_go_of(&mut enigo, lingering);
    enigo
        .text(text)
        .map_err(|error| format!("Failed to send text directly: {error}"))
}

#[cfg(not(target_os = "macos"))]
fn keyboard() -> Result<enigo::Enigo, String> {
    enigo::Enigo::new(&enigo::Settings::default())
        .map_err(|error| format!("Failed to reach the keyboard: {error}"))
}

#[cfg(not(target_os = "macos"))]
fn let_go_of(enigo: &mut enigo::Enigo, held: Vec<HeldKey>) {
    for key in held {
        if let Err(error) = let_go(enigo, key) {
            log::warn!("{key:?} stays held and may change the shortcut: {error}");
        }
    }
}

#[cfg(target_os = "windows")]
fn let_go(enigo: &mut enigo::Enigo, key: HeldKey) -> enigo::InputResult<()> {
    use enigo::Keyboard;
    enigo.key(
        enigo::Key::Other(key.code.into()),
        enigo::Direction::Release,
    )
}

#[cfg(target_os = "linux")]
fn let_go(enigo: &mut enigo::Enigo, key: HeldKey) -> enigo::InputResult<()> {
    use enigo::Keyboard;
    enigo.raw(key.code, enigo::Direction::Release)
}
