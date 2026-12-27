//! Past chats, kept on this computer so one can be found again and continued.

mod store;

use std::sync::Arc;

use chrono::Utc;
use tauri::State;

use store::ChatToSave;
pub(crate) use store::{ChatStore, ChatSummary};

#[tauri::command]
pub(crate) fn save_chat(
    store: State<'_, Arc<ChatStore>>,
    id: Option<i64>,
    title: String,
    content: String,
) -> Result<i64, String> {
    let chat = ChatToSave {
        id,
        title: &title,
        content: &content,
    };
    store
        .save(&chat, Utc::now().timestamp())
        .map_err(|error| format!("{error:#}"))
}

#[tauri::command]
pub(crate) fn list_chats(store: State<'_, Arc<ChatStore>>) -> Result<Vec<ChatSummary>, String> {
    store.list().map_err(|error| format!("{error:#}"))
}

#[tauri::command]
pub(crate) fn read_chat(store: State<'_, Arc<ChatStore>>, id: i64) -> Result<String, String> {
    store.content(id).map_err(|error| format!("{error:#}"))
}

#[tauri::command]
pub(crate) fn delete_chat(store: State<'_, Arc<ChatStore>>, id: i64) -> Result<(), String> {
    store.delete(id).map_err(|error| format!("{error:#}"))
}
