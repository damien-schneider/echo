#[cfg(target_os = "linux")]
use log::{debug, info, warn};
#[cfg(target_os = "linux")]
use tauri::{Runtime, WebviewWindow};

pub fn is_wayland() -> bool {
    cfg!(target_os = "linux")
        && names_wayland(
            std::env::var("XDG_SESSION_TYPE").ok().as_deref(),
            std::env::var("WAYLAND_DISPLAY").ok().as_deref(),
        )
}

/// Sway started from a text console says `tty` as its session type and only sets the display.
fn names_wayland(session_type: Option<&str>, display: Option<&str>) -> bool {
    session_type.is_some_and(|session| session.eq_ignore_ascii_case("wayland"))
        || display.is_some_and(|display| !display.is_empty())
}

/// GNOME offers no layer-shell, so a Wayland window can neither pick its place there nor stay above the others.
/// An X11 window can do both; Wayland stays second for a session without XWayland.
#[cfg(any(target_os = "linux", test))]
fn gdk_backend_for(desktop: Option<&str>, chosen_by_user: Option<&str>) -> Option<&'static str> {
    let is_gnome = desktop?.split(':').any(|name| name == "GNOME");
    (is_gnome && chosen_by_user.is_none()).then_some("x11,wayland")
}

#[cfg(any(target_os = "linux", test))]
const GDK_BACKEND: &str = "GDK_BACKEND";

/// Stays beside the backend Echo chose: a restarted Echo inherits both, and could not tell the choice from the user's.
#[cfg(any(target_os = "linux", test))]
const CHOSEN_BY_ECHO: &str = "ECHO_CHOSE_GDK_BACKEND";

#[cfg(any(target_os = "linux", test))]
pub const BACKEND_VARIABLES: [&str; 2] = [GDK_BACKEND, CHOSEN_BY_ECHO];

#[cfg(target_os = "linux")]
pub fn echo_chose_gdk_backend() -> bool {
    std::env::var_os(CHOSEN_BY_ECHO).is_some()
}

/// Call before GTK starts: it picks its backend once.
/// The variable stays set after that: each WebKit web process starts GTK again and reads it.
#[cfg(target_os = "linux")]
pub fn choose_gdk_backend() {
    if !is_wayland() {
        return;
    }
    let desktop = std::env::var("XDG_CURRENT_DESKTOP").ok();
    let chosen_by_user = std::env::var(GDK_BACKEND).ok();
    if let Some(backend) = gdk_backend_for(desktop.as_deref(), chosen_by_user.as_deref()) {
        std::env::set_var(GDK_BACKEND, backend);
        std::env::set_var(CHOSEN_BY_ECHO, "1");
    }
}

/// Top, bottom, left, right.
#[cfg(target_os = "linux")]
type AnchoredEdges = (bool, bool, bool, bool);

/// What the compositor needs to know about the island before each frame.
#[cfg(target_os = "linux")]
#[derive(Clone, Copy)]
pub struct IslandSurface {
    pub accepts_keyboard: bool,
    pub anchors: AnchoredEdges,
}

/// Main thread only, on a window that was never shown: GTK does not map again one already marked visible.
#[cfg(target_os = "linux")]
pub fn prepare_overlay_window<R: Runtime>(window: &WebviewWindow<R>) {
    if let Err(error) = init_layer_shell(window) {
        info!("[Overlay] No layer-shell surface, using a window kept above the others: {error}");
        configure_gnome_overlay(window);
    }
}

#[cfg(target_os = "linux")]
fn init_layer_shell<R: Runtime>(window: &WebviewWindow<R>) -> Result<(), String> {
    use gtk::prelude::*;
    use gtk_layer_shell::LayerShell;

    let gtk_window = window
        .gtk_window()
        .map_err(|error| format!("Failed to get GTK window: {error}"))?;
    if !gtk_layer_shell::is_supported() {
        return Err("this compositor has no layer-shell protocol".to_string());
    }
    // gtk-layer-shell needs init before GTK realize — Tauri `build()` already realized it
    if gtk_window.is_realized() {
        debug!("[LayerShell] Window already realized, unrealizing before init...");
        gtk_window.unrealize();
    }
    gtk_window.init_layer_shell();
    gtk_window.set_layer(gtk_layer_shell::Layer::Overlay);
    // zone 0 — reserves no space, never reflows other windows
    gtk_window.set_exclusive_zone(0);
    info!("[LayerShell] Overlay window configured (will realize on first show)");
    Ok(())
}

/// GTK aborts the app when called off the main thread, and command threads render the island too.
#[cfg(target_os = "linux")]
pub fn present_overlay_window<R: Runtime>(window: &WebviewWindow<R>, surface: IslandSurface) {
    if !is_wayland() {
        return;
    }
    let target = window.clone();
    let scheduled = window.run_on_main_thread(move || {
        update_layer_surface(&target, surface);
        present_gnome_overlay(&target);
    });
    if let Err(error) = scheduled {
        warn!("[Wayland] Could not schedule the overlay update: {error}");
    }
}

#[cfg(target_os = "linux")]
fn update_layer_surface<R: Runtime>(window: &WebviewWindow<R>, surface: IslandSurface) {
    use gtk_layer_shell::{Edge, LayerShell};

    let gtk_window = match window.gtk_window() {
        Ok(gtk_window) => gtk_window,
        Err(error) => {
            warn!("[LayerShell] Could not get GTK window for update: {error}");
            return;
        }
    };
    if !gtk_window.is_layer_window() {
        return;
    }
    let (top, bottom, left, right) = surface.anchors;
    gtk_window.set_anchor(Edge::Top, top);
    gtk_window.set_anchor(Edge::Bottom, bottom);
    gtk_window.set_anchor(Edge::Left, left);
    gtk_window.set_anchor(Edge::Right, right);
    gtk_window.set_keyboard_mode(layer_keyboard_mode(surface.accepts_keyboard));
}

/// On demand, never exclusive: the user must be able to click back into their own app while the chat is open.
#[cfg(target_os = "linux")]
fn layer_keyboard_mode(accepts_keyboard: bool) -> gtk_layer_shell::KeyboardMode {
    if accepts_keyboard {
        gtk_layer_shell::KeyboardMode::OnDemand
    } else {
        gtk_layer_shell::KeyboardMode::None
    }
}

#[cfg(target_os = "linux")]
fn configure_gnome_overlay<R: Runtime>(window: &WebviewWindow<R>) {
    use gtk::prelude::*;

    let gtk_window = match window.gtk_window() {
        Ok(w) => w,
        Err(e) => {
            warn!("[Wayland] Could not get GTK window for configure: {:?}", e);
            return;
        }
    };

    let policy = gnome_overlay_focus_policy();

    info!("[Wayland] Configuring GNOME overlay fallback (keep_above, no focus)");
    gtk_window.set_keep_above(policy.keep_above);
    gtk_window.set_accept_focus(policy.accept_focus);
    gtk_window.set_focus_on_map(policy.focus_on_map);
    debug!(
        "[Wayland] Set accept_focus={}, focus_on_map={}",
        policy.accept_focus, policy.focus_on_map
    );
}

#[cfg(target_os = "linux")]
fn present_gnome_overlay<R: Runtime>(window: &WebviewWindow<R>) {
    use gtk::prelude::*;

    let gtk_window = match window.gtk_window() {
        Ok(w) => w,
        Err(e) => {
            warn!("[Wayland] Could not get GTK window for present: {:?}", e);
            return;
        }
    };

    let policy = gnome_overlay_focus_policy();

    info!("[Wayland] Showing GNOME overlay (set_keep_above, no focus steal)");

    gtk_window.set_keep_above(policy.keep_above);
    gtk_window.set_accept_focus(policy.accept_focus);
    gtk_window.set_focus_on_map(policy.focus_on_map);

    // show() not present() — present() steals keyboard focus on GNOME
    gtk_window.show();
}

#[derive(Debug, PartialEq)]
#[cfg(any(target_os = "linux", test))]
pub struct GnomeOverlayFocusPolicy {
    pub accept_focus: bool,
    pub focus_on_map: bool,
    /// `present()` steals focus on GNOME; `show()` does not
    pub use_present: bool,
    pub keep_above: bool,
}

/// Overlay must never steal focus from user's active app.
#[cfg(any(target_os = "linux", test))]
pub fn gnome_overlay_focus_policy() -> GnomeOverlayFocusPolicy {
    GnomeOverlayFocusPolicy {
        accept_focus: false,
        focus_on_map: false,
        use_present: false,
        keep_above: true,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_wayland_session_is_recognised_however_it_was_started() {
        assert!(names_wayland(Some("wayland"), Some("wayland-0")));
        assert!(names_wayland(Some("Wayland"), None));
        assert!(names_wayland(Some("tty"), Some("wayland-1")));
        assert!(names_wayland(None, Some("wayland-1")));
    }

    #[test]
    fn an_x11_session_is_not_taken_for_wayland() {
        assert!(!names_wayland(Some("x11"), None));
        assert!(!names_wayland(Some("x11"), Some("")));
        assert!(!names_wayland(None, None));
    }

    #[test]
    fn a_gnome_session_draws_through_x11_first() {
        for desktop in ["GNOME", "ubuntu:GNOME", "GNOME-Classic:GNOME"] {
            assert_eq!(gdk_backend_for(Some(desktop), None), Some("x11,wayland"));
        }
    }

    #[test]
    fn a_desktop_with_layer_shell_keeps_its_own_backend() {
        for desktop in [Some("KDE"), Some("sway"), Some("Hyprland"), None] {
            assert_eq!(gdk_backend_for(desktop, None), None);
        }
    }

    #[test]
    fn a_backend_the_user_set_wins() {
        assert_eq!(gdk_backend_for(Some("GNOME"), Some("wayland")), None);
    }

    #[test]
    fn gnome_overlay_must_not_accept_focus() {
        let policy = gnome_overlay_focus_policy();
        assert!(
            !policy.accept_focus,
            "Overlay must not accept keyboard focus — it would steal focus from the user's app"
        );
    }

    #[test]
    fn gnome_overlay_must_not_focus_on_map() {
        let policy = gnome_overlay_focus_policy();
        assert!(
            !policy.focus_on_map,
            "Overlay must not grab focus when mapped — it would interrupt the user"
        );
    }

    #[test]
    fn gnome_overlay_must_not_use_present() {
        let policy = gnome_overlay_focus_policy();
        assert!(
            !policy.use_present,
            "present() steals focus on GNOME — use show()/set_visible instead"
        );
    }

    #[test]
    fn gnome_overlay_must_stay_on_top() {
        let policy = gnome_overlay_focus_policy();
        assert!(
            policy.keep_above,
            "Overlay must be kept above other windows"
        );
    }
}
