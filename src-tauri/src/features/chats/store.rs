use anyhow::{ensure, Context, Result};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

use crate::managers::database;

/// Older chats go away by themselves, so the list stays one a person can scan.
const CHATS_KEPT: i64 = 100;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(crate) struct ChatSummary {
    pub(crate) id: i64,
    pub(crate) title: String,
    pub(crate) updated_at: i64,
}

/// What a chat says after a turn. `id` is `None` until it is saved once.
pub(super) struct ChatToSave<'a> {
    pub(super) id: Option<i64>,
    pub(super) title: &'a str,
    /// Written and read back by the panel alone.
    pub(super) content: &'a str,
}

pub(crate) struct ChatStore {
    db_path: PathBuf,
}

impl ChatStore {
    pub(crate) fn new(app: &AppHandle) -> Result<Self> {
        let db_path = app.path().app_data_dir()?.join("history.db");
        database::initialize_database(&db_path)
            .context("Failed to initialize the chats database")?;
        Ok(Self { db_path })
    }

    pub(super) fn save(&self, chat: &ChatToSave<'_>, now: i64) -> Result<i64> {
        save_chat(&self.connection()?, chat, now)
    }

    pub(super) fn list(&self) -> Result<Vec<ChatSummary>> {
        list_chats(&self.connection()?)
    }

    pub(super) fn content(&self, id: i64) -> Result<String> {
        chat_content(&self.connection()?, id)
    }

    pub(super) fn delete(&self, id: i64) -> Result<()> {
        delete_chat(&self.connection()?, id)
    }

    fn connection(&self) -> Result<Connection> {
        Connection::open(&self.db_path)
            .with_context(|| format!("Failed to open the chats database at {:?}", self.db_path))
    }
}

fn save_chat(conn: &Connection, chat: &ChatToSave<'_>, now: i64) -> Result<i64> {
    let id = conn
        .query_row(
            // a chat deleted while it was open is saved again under its own id
            "INSERT INTO chats (id, title, content, updated_at) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT (id) DO UPDATE
             SET title = excluded.title, content = excluded.content, updated_at = excluded.updated_at
             RETURNING id",
            params![chat.id, chat.title, chat.content, now],
            |row| row.get(0),
        )
        .context("Failed to save the chat")?;
    conn.execute(
        "DELETE FROM chats WHERE id NOT IN
         (SELECT id FROM chats ORDER BY updated_at DESC, id DESC LIMIT ?1)",
        [CHATS_KEPT],
    )
    .context("Failed to remove the oldest chats")?;
    Ok(id)
}

fn list_chats(conn: &Connection) -> Result<Vec<ChatSummary>> {
    conn.prepare("SELECT id, title, updated_at FROM chats ORDER BY updated_at DESC, id DESC")
        .context("Failed to prepare the chats query")?
        .query_map([], |row| {
            Ok(ChatSummary {
                id: row.get(0)?,
                title: row.get(1)?,
                updated_at: row.get(2)?,
            })
        })
        .context("Failed to read chats")?
        .collect::<Result<Vec<_>, _>>()
        .context("Failed to read chats")
}

fn chat_content(conn: &Connection, id: i64) -> Result<String> {
    conn.query_row("SELECT content FROM chats WHERE id = ?1", [id], |row| {
        row.get(0)
    })
    .optional()
    .context("Failed to read the chat")?
    .context("This chat no longer exists")
}

fn delete_chat(conn: &Connection, id: i64) -> Result<()> {
    let deleted = conn
        .execute("DELETE FROM chats WHERE id = ?1", [id])
        .context("Failed to delete the chat")?;
    ensure!(deleted > 0, "Chat {id} no longer exists");
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    fn database() -> Result<(TempDir, Connection)> {
        let directory = TempDir::new()?;
        let db_path = directory.path().join("history.db");
        database::initialize_database(&db_path)?;
        let conn = Connection::open(&db_path)?;
        Ok((directory, conn))
    }

    fn chat(id: Option<i64>, title: &'static str) -> ChatToSave<'static> {
        ChatToSave {
            id,
            title,
            content: title,
        }
    }

    fn titles(conn: &Connection) -> Result<Vec<String>> {
        Ok(list_chats(conn)?.into_iter().map(|c| c.title).collect())
    }

    #[test]
    fn a_chat_that_goes_on_stays_one_chat_and_comes_back_first() -> Result<()> {
        let (_directory, conn) = database()?;
        let visa = save_chat(&conn, &chat(None, "Visa"), 100)?;
        save_chat(&conn, &chat(None, "Recipe"), 200)?;

        assert_eq!(
            save_chat(&conn, &chat(Some(visa), "Visa, again"), 300)?,
            visa
        );

        assert_eq!(titles(&conn)?, ["Visa, again", "Recipe"]);
        assert_eq!(chat_content(&conn, visa)?, "Visa, again");
        Ok(())
    }

    #[test]
    fn a_deleted_chat_is_gone_and_only_that_one() -> Result<()> {
        let (_directory, conn) = database()?;
        let visa = save_chat(&conn, &chat(None, "Visa"), 100)?;
        save_chat(&conn, &chat(None, "Recipe"), 200)?;

        delete_chat(&conn, visa)?;

        assert_eq!(titles(&conn)?, ["Recipe"]);
        assert!(chat_content(&conn, visa).is_err());
        assert!(delete_chat(&conn, visa).is_err());
        Ok(())
    }

    #[test]
    fn the_oldest_chats_leave_when_there_are_too_many() -> Result<()> {
        let (_directory, conn) = database()?;
        let oldest = save_chat(&conn, &chat(None, "Oldest"), 0)?;
        for at in 1..=CHATS_KEPT {
            save_chat(&conn, &chat(None, "Newer"), at)?;
        }

        assert!(chat_content(&conn, oldest).is_err());
        assert_eq!(list_chats(&conn)?.len(), usize::try_from(CHATS_KEPT)?);
        Ok(())
    }
}
