use super::types::InputEntry;
use rusqlite::Connection;
use std::path::Path;
use tauri::{AppHandle, Emitter};

/// The typed-text database, with its table in place even before anything was saved.
pub fn open_input_db(db_path: &Path) -> rusqlite::Result<Connection> {
    let conn = Connection::open(db_path)?;
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS input_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            app_name TEXT NOT NULL,
            app_bundle_id TEXT,
            window_title TEXT,
            content TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            duration_ms INTEGER DEFAULT 0,
            app_pid INTEGER
        );
        CREATE INDEX IF NOT EXISTS idx_input_entries_timestamp ON input_entries(timestamp);
        CREATE INDEX IF NOT EXISTS idx_input_entries_app ON input_entries(app_bundle_id)",
    )?;
    // app_pid arrived in a later version
    if !conn.column_exists(None, "input_entries", "app_pid")? {
        conn.execute("ALTER TABLE input_entries ADD COLUMN app_pid INTEGER", [])?;
    }
    Ok(conn)
}

pub fn save_entry_to_db(db_path: &Path, entry: &InputEntry, app_handle: &AppHandle) {
    match open_input_db(db_path) {
        Ok(conn) => {
            let result = conn.execute(
                "INSERT INTO input_entries (app_name, app_bundle_id, window_title, content, timestamp, duration_ms, app_pid) 
                 VALUES (?1, ?2, NULL, ?3, ?4, ?5, ?6)",
                (
                    &entry.app_name,
                    &entry.app_bundle_id,
                    &entry.content,
                    entry.timestamp,
                    entry.duration_ms,
                    entry.app_pid,
                ),
            );

            match result {
                Ok(_) => {
                    log::info!(
                        "[InputTracker] Saved to DB: app={} (pid={:?}), len={}",
                        entry.app_name,
                        entry.app_pid,
                        entry.content.len()
                    );
                    if let Err(e) = app_handle.emit("input-entries-updated", ()) {
                        log::warn!("[InputTracker] Failed to emit update event: {}", e);
                    }
                }
                Err(e) => log::error!("[InputTracker] DB save failed: {}", e),
            }
        }
        Err(e) => log::error!("[InputTracker] DB open failed: {}", e),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry_count(conn: &Connection) -> i64 {
        conn.query_row("SELECT COUNT(app_pid) FROM input_entries", [], |row| {
            row.get(0)
        })
        .unwrap()
    }

    #[test]
    fn a_database_nothing_was_saved_in_reads_as_empty() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("echo.db");
        std::fs::File::create(&path).unwrap();
        assert_eq!(entry_count(&open_input_db(&path).unwrap()), 0);
    }

    #[test]
    fn a_table_from_before_app_pid_gains_the_column() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("echo.db");
        Connection::open(&path)
            .unwrap()
            .execute_batch(
                "CREATE TABLE input_entries (
                    id INTEGER PRIMARY KEY, app_name TEXT NOT NULL, app_bundle_id TEXT,
                    content TEXT NOT NULL, timestamp INTEGER NOT NULL
                )",
            )
            .unwrap();
        assert_eq!(entry_count(&open_input_db(&path).unwrap()), 0);
        assert!(open_input_db(&path).is_ok());
    }
}
