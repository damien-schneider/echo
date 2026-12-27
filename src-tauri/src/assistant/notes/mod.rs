//! Notes are plain text files in one folder, so the user can read them without Echo.

mod file_name;

use anyhow::{bail, Context, Result};
use std::fs::{self, OpenOptions};
use std::io::{ErrorKind, Write};
use std::path::PathBuf;
use std::time::SystemTime;

use crate::assistant::words::{excerpt, folded, search_words, title_has_words, words_found};
use file_name::note_title;

const SAME_TITLE_LIMIT: u32 = 1000;
const EXCERPT_LENGTH: usize = 400;

pub(super) struct Notes {
    folder: PathBuf,
}

#[derive(Debug, PartialEq, Eq)]
pub(super) struct FoundNote {
    pub(super) title: String,
    pub(super) excerpt: String,
}

#[derive(Debug, PartialEq, Eq)]
pub(super) enum Added {
    ToNote(String),
    /// No note had that name, so one was created.
    ToNewNote(String),
}

struct StoredNote {
    title: String,
    path: PathBuf,
    changed: SystemTime,
}

impl Notes {
    pub(super) fn in_folder(folder: PathBuf) -> Self {
        Self { folder }
    }

    /// A note already saved under this title holds someone's words: the new one takes a number.
    pub(super) fn create(&self, title: &str, content: &str) -> Result<String> {
        fs::create_dir_all(&self.folder).context("the notes folder can’t be created")?;
        let title = note_title(title, content);
        for copy in 1..=SAME_TITLE_LIMIT {
            let name = if copy == 1 {
                title.clone()
            } else {
                format!("{title} {copy}")
            };
            let path = self.folder.join(format!("{name}.txt"));
            match OpenOptions::new().write(true).create_new(true).open(&path) {
                Ok(mut note) => {
                    note.write_all(content.trim().as_bytes())
                        .context("the note can’t be written")?;
                    return Ok(name);
                }
                Err(error) if error.kind() == ErrorKind::AlreadyExists => {}
                Err(error) => return Err(error).context("the note can’t be written"),
            }
        }
        bail!("too many notes are already named “{title}”")
    }

    pub(super) fn add_to(&self, title: &str, content: &str) -> Result<Added> {
        let Some(note) = self.named(title)? else {
            return self.create(title, content).map(Added::ToNewNote);
        };
        let written = fs::read_to_string(&note.path).context("the note can’t be read")?;
        let line_break = if written.is_empty() || written.ends_with('\n') {
            ""
        } else {
            "\n"
        };
        let mut file = OpenOptions::new()
            .append(true)
            .open(&note.path)
            .context("the note can’t be opened")?;
        file.write_all(format!("{line_break}{}", content.trim()).as_bytes())
            .context("the note can’t be written")?;
        Ok(Added::ToNote(note.title))
    }

    /// The best matches first, or the latest notes when the query names nothing.
    pub(super) fn search(&self, query: &str, limit: usize) -> Result<Vec<FoundNote>> {
        let words = search_words(query);
        let mut found = Vec::new();
        for note in self.stored()? {
            // another app may have saved it in an older encoding: most of it still reads
            let bytes =
                fs::read(&note.path).with_context(|| format!("“{}” can’t be read", note.title))?;
            let content = String::from_utf8_lossy(&bytes);
            let matching = words_found(&words, &format!("{} {content}", note.title));
            if matching > 0 || words.is_empty() {
                let excerpt = excerpt(&words, &content, EXCERPT_LENGTH);
                found.push((
                    matching,
                    FoundNote {
                        title: note.title,
                        excerpt,
                    },
                ));
            }
        }
        found.sort_by_key(|(matching, _)| std::cmp::Reverse(*matching));
        Ok(found
            .into_iter()
            .map(|(_, note)| note)
            .take(limit)
            .collect())
    }

    /// Latest first. A folder nobody wrote in yet is empty, not an error.
    fn stored(&self) -> Result<Vec<StoredNote>> {
        let entries = match fs::read_dir(&self.folder) {
            Ok(entries) => entries,
            Err(error) if error.kind() == ErrorKind::NotFound => return Ok(Vec::new()),
            Err(error) => return Err(error).context("the notes folder can’t be read"),
        };
        let mut notes = Vec::new();
        for entry in entries {
            let entry = entry.context("the notes folder can’t be read")?;
            let path = entry.path();
            let is_note = path.extension().is_some_and(|extension| extension == "txt");
            let Some(title) = path.file_stem().and_then(|title| title.to_str()) else {
                continue;
            };
            if is_note {
                notes.push(StoredNote {
                    title: title.to_string(),
                    changed: entry.metadata()?.modified()?,
                    path,
                });
            }
        }
        notes.sort_by_key(|note| std::cmp::Reverse(note.changed));
        Ok(notes)
    }

    /// "my groceries note" and "Groceries" are the same note to the person asking.
    fn named(&self, title: &str) -> Result<Option<StoredNote>> {
        let wanted = folded(&note_title(title, ""));
        let mut notes = self.stored()?;
        let exact = notes
            .iter()
            .position(|note| folded(&note.title) == wanted)
            .or_else(|| {
                let words = search_words(&wanted);
                notes
                    .iter()
                    .position(|note| !words.is_empty() && title_has_words(&note.title, &words))
            });
        Ok(exact.map(|index| notes.swap_remove(index)))
    }
}

#[cfg(test)]
mod tests {
    use super::{Added, Notes};
    use anyhow::Result;

    struct Folder {
        notes: Notes,
        _kept: tempfile::TempDir,
    }

    fn folder() -> Result<Folder> {
        let kept = tempfile::tempdir()?;
        Ok(Folder {
            notes: Notes::in_folder(kept.path().join("notes")),
            _kept: kept,
        })
    }

    fn content(folder: &Folder, title: &str) -> Result<String> {
        Ok(std::fs::read_to_string(
            folder.notes.folder.join(format!("{title}.txt")),
        )?)
    }

    #[test]
    fn a_second_note_with_the_same_title_keeps_the_first() -> Result<()> {
        let folder = folder()?;

        let first = folder.notes.create("Groceries", "milk")?;
        let second = folder.notes.create("Groceries", "bread")?;

        assert_eq!(content(&folder, &first)?, "milk");
        assert_eq!(content(&folder, &second)?, "bread");
        Ok(())
    }

    #[test]
    fn adding_finds_the_note_whatever_the_case_or_the_accents() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Idées projet", "un")?;

        let added = folder.notes.add_to("idees Projet", "deux")?;

        assert_eq!(added, Added::ToNote("Idées projet".to_string()));
        assert_eq!(content(&folder, "Idées projet")?, "un\ndeux");
        Ok(())
    }

    #[test]
    fn adding_to_a_note_that_does_not_exist_creates_it_and_says_so() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Trip", "passport")?;

        let added = folder.notes.add_to("Groceries", "milk")?;

        assert_eq!(added, Added::ToNewNote("Groceries".to_string()));
        assert_eq!(content(&folder, "Trip")?, "passport");
        Ok(())
    }

    #[test]
    fn adding_never_lands_in_a_note_whose_name_only_starts_the_same() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Workout", "squats")?;
        folder.notes.create("Trips to Japan", "passport")?;

        let to_work = folder.notes.add_to("Work", "call the bank")?;
        let to_trip = folder.notes.add_to("trip Japan", "photos")?;

        assert_eq!(to_work, Added::ToNewNote("Work".to_string()));
        assert_eq!(to_trip, Added::ToNote("Trips to Japan".to_string()));
        assert_eq!(content(&folder, "Workout")?, "squats");
        Ok(())
    }

    #[test]
    fn a_note_saved_in_an_older_encoding_never_blocks_the_search() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Visa", "embassy")?;
        std::fs::write(folder.notes.folder.join("Old.txt"), b"caf\xe9 embassy")?;

        assert_eq!(folder.notes.search("embassy", 5)?.len(), 2);
        Ok(())
    }

    #[test]
    fn a_long_note_written_without_spaces_is_saved() -> Result<()> {
        let folder = folder()?;

        let title = folder.notes.create("", &"あ".repeat(400))?;

        assert_eq!(content(&folder, &title)?.chars().count(), 400);
        Ok(())
    }

    #[test]
    fn a_search_reads_titles_and_contents_and_puts_the_best_match_first() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Visa", "embassy, two photos")?;
        folder
            .notes
            .create("Trip", "visa for Japan, photos to print")?;
        folder.notes.create("Groceries", "milk")?;

        let titles: Vec<String> = folder
            .notes
            .search("visa Japan", 5)?
            .into_iter()
            .map(|note| note.title)
            .collect();

        assert_eq!(titles, ["Trip", "Visa"]);
        Ok(())
    }

    #[test]
    fn without_any_note_a_search_finds_nothing() -> Result<()> {
        assert!(folder()?.notes.search("visa", 5)?.is_empty());
        Ok(())
    }

    #[test]
    fn a_search_for_nothing_in_particular_lists_the_notes() -> Result<()> {
        let folder = folder()?;
        folder.notes.create("Visa", "embassy")?;
        folder.notes.create("Groceries", "milk")?;

        assert_eq!(folder.notes.search("", 5)?.len(), 2);
        assert_eq!(folder.notes.search("", 1)?.len(), 1);
        Ok(())
    }
}
