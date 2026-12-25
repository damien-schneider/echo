//! Words the frontend also uses; src/lib/copy.ts holds the same strings.

pub(crate) const DOWNLOAD_FAILED: &str = "Download failed. Check your connection, then retry.";

/// "this Mac" in copy, worded like `thisDevice()` in src/lib/os.ts.
pub(crate) const THIS_DEVICE: &str = if cfg!(target_os = "macos") {
    "this Mac"
} else if cfg!(target_os = "windows") {
    "this PC"
} else {
    "this computer"
};
