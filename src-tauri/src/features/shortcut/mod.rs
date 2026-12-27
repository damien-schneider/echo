pub mod bindings;
mod combo;
pub mod failures;
#[cfg(target_os = "macos")]
pub mod fn_key;
pub mod init;
pub mod overlay_keys;
#[cfg(any(target_os = "linux", test))]
mod portal_trigger;
pub mod settings;

#[cfg(target_os = "linux")]
pub mod wayland;

pub use init::init_shortcuts;

#[cfg(target_os = "linux")]
pub use wayland::init_wayland_state;

/// `None` where Echo binds its keys itself; on Wayland, empty until the desktop has bound some.
#[tauri::command]
pub fn get_wayland_shortcuts(app: tauri::AppHandle) -> Option<Vec<WaylandShortcut>> {
    #[cfg(target_os = "linux")]
    {
        crate::wayland::is_wayland().then(|| wayland::get_wayland_shortcuts(&app))
    }
    #[cfg(not(target_os = "linux"))]
    {
        let _ = app;
        None
    }
}

/// The keys the desktop really bound, which the person may have changed in its own dialog.
#[derive(Debug, Clone, serde::Serialize)]
pub struct WaylandShortcut {
    pub id: String,
    pub trigger: String,
}
