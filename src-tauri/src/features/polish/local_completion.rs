use anyhow::{Context, Result};
use std::sync::Arc;

use super::manager::PolishManager;

impl PolishManager {
    /// `None` when the chosen model can't pick tools.
    pub(crate) async fn tool_choice(&self, body: &serde_json::Value) -> Result<Option<String>> {
        if !self.supports_voice_commands() {
            return Ok(None);
        }
        let runtime = self
            .prepared_runtime()
            .await
            .context("Failed to prepare the local model to pick a tool")?;
        if !self.supports_voice_commands() {
            return Ok(None);
        }
        runtime.tool_choice(body).await.map(Some)
    }

    /// Loading the weights while the user still speaks keeps the reload out of the paste delay.
    pub(crate) fn warm_up_for_post_processing(self: &Arc<Self>) {
        if !self.is_downloaded() {
            return;
        }
        let manager = Arc::clone(self);
        tauri::async_runtime::spawn(async move {
            if let Err(error) = manager.prepare().await {
                log::warn!("Could not warm the local model for post-processing: {error:#}");
            }
        });
    }
}
