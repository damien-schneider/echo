//! Echo's own way to ask an X11 app for a selection, be it the clipboard or the highlighted text.

use anyhow::{ensure, Context, Result};
use std::time::Instant;
use x11rb::connection::Connection;
use x11rb::protocol::xproto::{
    Atom, AtomEnum, ConnectionExt, CreateWindowAux, EventMask, Property, Window, WindowClass,
};
use x11rb::protocol::Event;
use x11rb::rust_connection::RustConnection;
use x11rb::{COPY_FROM_PARENT, CURRENT_TIME, NONE};

use super::{read, CopySource, Reply, Transfer, Value};

/// In 32-bit units, far above what one X11 reply can carry.
const WHOLE_PROPERTY: u32 = u32::MAX / 4;

/// Connected for one reading only: the late answer of an app given up on dies with its connection.
pub(crate) struct SelectionReader {
    connection: RustConnection,
    window: Window,
    selection: Atom,
    /// Where on Echo's window the app leaves what it was asked for.
    drop_off: Atom,
}

impl SelectionReader {
    pub(crate) fn open(selection: &str) -> Result<Self> {
        let (connection, screen_index) = x11rb::connect(None)?;
        let root = connection
            .setup()
            .roots
            .get(screen_index)
            .context("the X display has no screen")?
            .root;
        let window = connection.generate_id()?;
        connection
            .create_window(
                0,
                window,
                root,
                0,
                0,
                1,
                1,
                0,
                WindowClass::INPUT_ONLY,
                COPY_FROM_PARENT,
                &CreateWindowAux::new().event_mask(EventMask::PROPERTY_CHANGE),
            )?
            .check()?;
        Ok(Self {
            selection: intern(&connection, selection)?,
            drop_off: intern(&connection, "ECHO_SELECTION")?,
            connection,
            window,
        })
    }

    pub(crate) fn transfer_until(&self, deadline: Instant) -> Result<Transfer> {
        Ok(Transfer {
            in_pieces: intern(&self.connection, "INCR")?,
            deadline,
        })
    }

    /// `None` when the app refuses this format, or hands over something else than bytes.
    pub(crate) fn bytes_as(&self, format: &str, transfer: &Transfer) -> Result<Option<Vec<u8>>> {
        let target = intern(&self.connection, format)?;
        let value = read(self, target, transfer)?;
        // A value of another kind could not be written back under the name it was asked by
        Ok(value
            .filter(|value| value.kind == target && value.bits_per_unit == 8)
            .map(|value| value.bytes))
    }

    /// The only proof that nothing is selected: silence and refusals look the same from here.
    pub(crate) fn has_an_owner(&self) -> Result<bool> {
        let owner = self.connection.get_selection_owner(self.selection)?;
        Ok(owner.reply()?.owner != NONE)
    }

    pub(crate) fn offered_names(&self, transfer: &Transfer) -> Result<Vec<String>> {
        let targets = read(self, intern(&self.connection, "TARGETS")?, transfer)?
            .context("the app it was copied from does not list its formats")?;
        targets
            .bytes
            .chunks_exact(4)
            .map(|atom| self.name_of(u32::from_ne_bytes([atom[0], atom[1], atom[2], atom[3]])))
            .collect()
    }

    fn name_of(&self, atom: Atom) -> Result<String> {
        let name = self.connection.get_atom_name(atom)?.reply()?.name;
        Ok(String::from_utf8_lossy(&name).into_owned())
    }
}

impl CopySource for SelectionReader {
    fn ask_for(&self, target: Atom) -> Result<()> {
        self.connection.convert_selection(
            self.window,
            self.selection,
            target,
            self.drop_off,
            CURRENT_TIME,
        )?;
        self.connection.flush()?;
        Ok(())
    }

    fn next_reply(&self) -> Result<Option<Reply>> {
        while let Some(event) = self.connection.poll_for_event()? {
            match event {
                Event::SelectionNotify(answer) => {
                    return Ok(Some(Reply::Answer {
                        target: answer.target,
                        granted: answer.property != NONE,
                    }))
                }
                Event::PropertyNotify(change)
                    if change.atom == self.drop_off && change.state == Property::NEW_VALUE =>
                {
                    return Ok(Some(Reply::Piece))
                }
                _ => {}
            }
        }
        Ok(None)
    }

    fn take(&self) -> Result<Value> {
        let value = self
            .connection
            .get_property(
                true,
                self.window,
                self.drop_off,
                AtomEnum::ANY,
                0,
                WHOLE_PROPERTY,
            )?
            .reply()?;
        ensure!(value.bytes_after == 0, "a copied format came incomplete");
        Ok(Value {
            kind: value.type_,
            bits_per_unit: value.format,
            bytes: value.value,
        })
    }
}

fn intern(connection: &RustConnection, name: &str) -> Result<Atom> {
    Ok(connection
        .intern_atom(false, name.as_bytes())?
        .reply()?
        .atom)
}
