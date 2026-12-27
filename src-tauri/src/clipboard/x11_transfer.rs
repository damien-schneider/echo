//! How an X11 app hands over what was copied: it is asked for one format at a time, answers when it likes, and sends large values in pieces.

use anyhow::{ensure, Result};
use std::time::{Duration, Instant};

#[cfg(target_os = "linux")]
pub(crate) mod selection_reader;

type Atom = u32;

const LOOK_AGAIN_AFTER: Duration = Duration::from_millis(1);

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Reply {
    /// An app says no to a format by granting nothing.
    Answer { target: Atom, granted: bool },
    /// The next piece of a large value is there to take.
    Piece,
}

#[derive(Clone, Debug, PartialEq, Eq)]
struct Value {
    kind: Atom,
    bits_per_unit: u8,
    bytes: Vec<u8>,
}

trait CopySource {
    fn ask_for(&self, target: Atom) -> Result<()>;
    fn next_reply(&self) -> Result<Option<Reply>>;
    /// Taking a piece is also what makes the app send the next one.
    fn take(&self) -> Result<Value>;
}

/// `None` when the app refuses the format; an error when it stays silent, whose late answer must then reach nobody.
fn read(source: &impl CopySource, target: Atom, transfer: &Transfer) -> Result<Option<Value>> {
    source.ask_for(target)?;
    let granted = transfer.wait_for(source, |reply| match reply {
        Reply::Answer {
            target: answered,
            granted,
        } if answered == target => Some(granted),
        _ => None,
    })?;
    if !granted {
        return Ok(None);
    }
    let value = source.take()?;
    if value.kind != transfer.in_pieces {
        return Ok(Some(value));
    }
    transfer.collect_pieces(source).map(Some)
}

pub(crate) struct Transfer {
    /// The kind a value has when it only announces pieces to come (`INCR`).
    in_pieces: Atom,
    deadline: Instant,
}

impl Transfer {
    /// An empty piece is how the app says it was the last one.
    fn collect_pieces(&self, source: &impl CopySource) -> Result<Value> {
        let mut whole = self.next_piece(source)?;
        let mut more_is_coming = !whole.bytes.is_empty();
        while more_is_coming {
            let piece = self.next_piece(source)?;
            more_is_coming = !piece.bytes.is_empty();
            whole.bytes.extend(piece.bytes);
        }
        Ok(whole)
    }

    fn next_piece(&self, source: &impl CopySource) -> Result<Value> {
        self.wait_for(source, |reply| (reply == Reply::Piece).then_some(()))?;
        source.take()
    }

    fn wait_for<T>(
        &self,
        source: &impl CopySource,
        wanted: impl Fn(Reply) -> Option<T>,
    ) -> Result<T> {
        loop {
            let reply = source.next_reply()?;
            if let Some(found) = reply.and_then(&wanted) {
                return Ok(found);
            }
            ensure!(
                Instant::now() < self.deadline,
                "the app it was copied from does not answer"
            );
            if reply.is_none() {
                std::thread::sleep(LOOK_AGAIN_AFTER);
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::RefCell;
    use std::collections::VecDeque;

    const UTF8: Atom = 300;
    const PNG: Atom = 301;
    const INCR: Atom = 302;

    struct ScriptedApp {
        replies: RefCell<VecDeque<Reply>>,
        values: RefCell<VecDeque<Value>>,
    }

    impl CopySource for ScriptedApp {
        fn ask_for(&self, _target: Atom) -> Result<()> {
            Ok(())
        }

        fn next_reply(&self) -> Result<Option<Reply>> {
            Ok(self.replies.borrow_mut().pop_front())
        }

        fn take(&self) -> Result<Value> {
            let value = self.values.borrow_mut().pop_front();
            Ok(value.expect("a value is taken only once it was announced"))
        }
    }

    fn app(
        replies: impl IntoIterator<Item = Reply>,
        values: impl IntoIterator<Item = Value>,
    ) -> ScriptedApp {
        ScriptedApp {
            replies: RefCell::new(replies.into_iter().collect()),
            values: RefCell::new(values.into_iter().collect()),
        }
    }

    fn granted(target: Atom) -> Reply {
        Reply::Answer {
            target,
            granted: true,
        }
    }

    fn refused(target: Atom) -> Reply {
        Reply::Answer {
            target,
            granted: false,
        }
    }

    fn value(kind: Atom, bytes: &[u8]) -> Value {
        Value {
            kind,
            bits_per_unit: 8,
            bytes: bytes.to_vec(),
        }
    }

    fn within(patience: Duration) -> Transfer {
        Transfer {
            in_pieces: INCR,
            deadline: Instant::now() + patience,
        }
    }

    #[test]
    fn a_small_text_comes_in_one_answer() {
        let app = app([granted(UTF8)], [value(UTF8, b"copied")]);
        let read = read(&app, UTF8, &within(Duration::from_secs(5))).unwrap();
        assert_eq!(read, Some(value(UTF8, b"copied")));
    }

    /// Losing one piece would give a broken image back.
    #[test]
    fn a_large_image_is_put_together_from_all_its_pieces() {
        let app = app(
            [granted(PNG), Reply::Piece, Reply::Piece, Reply::Piece],
            [
                value(INCR, &[0, 0, 4, 0]),
                value(PNG, b"first "),
                value(PNG, b"second"),
                value(PNG, b""),
            ],
        );
        let read = read(&app, PNG, &within(Duration::from_secs(5))).unwrap();
        assert_eq!(read, Some(value(PNG, b"first second")));
    }

    #[test]
    fn a_refused_format_is_no_failure() {
        let app = app([refused(PNG)], []);
        assert_eq!(
            read(&app, PNG, &within(Duration::from_secs(5))).unwrap(),
            None
        );
    }

    /// Reading silence as "nothing copied" is what emptied the clipboard after a paste.
    #[test]
    fn a_silent_app_is_a_failure_and_never_an_empty_clipboard() {
        assert!(read(&app([], []), UTF8, &within(Duration::ZERO)).is_err());
    }

    #[test]
    fn an_app_that_stops_halfway_is_a_failure_and_never_half_an_image() {
        let app = app(
            [granted(PNG), Reply::Piece],
            [value(INCR, &[0, 0, 4, 0]), value(PNG, b"first ")],
        );
        assert!(read(&app, PNG, &within(Duration::from_millis(5))).is_err());
    }

    #[test]
    fn an_answer_about_another_format_is_never_taken_for_this_one() {
        let app = app([refused(UTF8), granted(PNG)], [value(PNG, b"image")]);
        let read = read(&app, PNG, &within(Duration::from_secs(5))).unwrap();
        assert_eq!(read, Some(value(PNG, b"image")));
    }
}
