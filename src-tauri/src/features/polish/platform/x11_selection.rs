use anyhow::Result;
use std::time::{Duration, Instant};

use x11rb::connection::Connection;
use x11rb::protocol::xproto::{Atom, AtomEnum, ConnectionExt, Window};
use x11rb::rust_connection::RustConnection;
use x11rb::NONE;

use super::DirectSelection;
use crate::clipboard::x11_transfer::selection_reader::SelectionReader;
use crate::paste_promise::same_client;

/// An owner silent past this reads as unavailable rather than stalling the shortcut.
const OWNER_REPLY_TIMEOUT: Duration = Duration::from_millis(150);

pub(super) struct FocusedSelection {
    pub(super) selection: DirectSelection,
    pub(super) focused_pid: Option<u32>,
}

struct Atoms {
    net_active_window: Atom,
    net_wm_pid: Atom,
}

/// PRIMARY holds whatever was last highlighted anywhere, so it only speaks for the focused window when that window's client owns it.
pub(super) fn focused_selection() -> FocusedSelection {
    let unavailable = FocusedSelection {
        selection: DirectSelection::Unavailable,
        focused_pid: None,
    };
    let Ok((connection, screen_index)) = x11rb::connect(None) else {
        return unavailable;
    };
    let Some(root) = connection
        .setup()
        .roots
        .get(screen_index)
        .map(|screen| screen.root)
    else {
        return unavailable;
    };
    let Some(atoms) = intern_atoms(&connection) else {
        return unavailable;
    };
    let Some(active) =
        window_property(&connection, root, atoms.net_active_window, AtomEnum::WINDOW)
            .filter(|&window| window != NONE)
    else {
        return unavailable;
    };
    let focused_pid = window_property(&connection, active, atoms.net_wm_pid, AtomEnum::CARDINAL);
    let selection = if focused_pid == Some(std::process::id()) {
        DirectSelection::Unavailable
    } else {
        primary_of_focused_client(&connection, active)
    };
    FocusedSelection {
        selection,
        focused_pid,
    }
}

fn intern_atoms(connection: &RustConnection) -> Option<Atoms> {
    let intern = |name: &str| -> Option<Atom> {
        Some(
            connection
                .intern_atom(false, name.as_bytes())
                .ok()?
                .reply()
                .ok()?
                .atom,
        )
    };
    Some(Atoms {
        net_active_window: intern("_NET_ACTIVE_WINDOW")?,
        net_wm_pid: intern("_NET_WM_PID")?,
    })
}

fn window_property(
    connection: &RustConnection,
    window: Window,
    property: Atom,
    kind: AtomEnum,
) -> Option<u32> {
    connection
        .get_property(false, window, property, kind, 0, 1)
        .ok()?
        .reply()
        .ok()?
        .value32()?
        .next()
}

fn primary_of_focused_client(connection: &RustConnection, active: Window) -> DirectSelection {
    let Some(owner) = connection
        .get_selection_owner(AtomEnum::PRIMARY.into())
        .ok()
        .and_then(|cookie| cookie.reply().ok())
        .map(|reply| reply.owner)
    else {
        return DirectSelection::Unavailable;
    };
    if owner == NONE || !same_client(owner, active, connection.setup().resource_id_mask) {
        return DirectSelection::Empty;
    }
    fetched_primary()
        .inspect_err(|error| log::debug!("The highlighted text could not be read: {error:#}"))
        .ok()
        .flatten()
        .unwrap_or(DirectSelection::Unavailable)
}

fn fetched_primary() -> Result<Option<DirectSelection>> {
    let primary = SelectionReader::open("PRIMARY")?;
    let transfer = primary.transfer_until(Instant::now() + OWNER_REPLY_TIMEOUT)?;
    if let Some(bytes) = primary.bytes_as("UTF8_STRING", &transfer)? {
        return Ok(Some(selection_of(String::from_utf8(bytes)?)));
    }
    let latin1 = primary.bytes_as("STRING", &transfer)?;
    Ok(latin1.map(|bytes| selection_of(bytes.into_iter().map(char::from).collect())))
}

fn selection_of(text: String) -> DirectSelection {
    if text.is_empty() {
        DirectSelection::Empty
    } else {
        DirectSelection::Text(text)
    }
}
