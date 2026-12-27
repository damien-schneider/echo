use crate::features::polish::manager::PolishManager;
use std::future::Future;
use std::sync::Arc;
use tauri::{AppHandle, Manager};

pub(crate) fn shutdown(app: &AppHandle) {
    let manager = app.state::<Arc<PolishManager>>();
    if let Err(error) = wait_for(manager.shutdown()) {
        log::error!("Failed to stop local Polish runtime during exit: {error:#}");
    }
}

/// The updater exits from an async task, where waiting without `block_in_place` panics.
fn wait_for<F: Future>(work: F) -> F::Output {
    tokio::task::block_in_place(|| tauri::async_runtime::block_on(work))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn an_update_running_in_an_async_task_can_wait_for_the_server_to_stop() {
        let update = tauri::async_runtime::spawn(async { wait_for(async { "stopped" }) });

        let waited = tauri::async_runtime::block_on(update);

        assert_eq!(waited.ok(), Some("stopped"));
    }
}
