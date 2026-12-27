//! Which of the formats a system lists can be read as bytes and written back.

/// AppKit also reports legacy names (`NSStringPboardType`); writing one back fails with "not a valid UTI string".
#[cfg(any(target_os = "macos", test))]
pub(super) fn is_uniform_type_identifier(name: &str) -> bool {
    name.contains('.')
        && !name.starts_with('.')
        && !name.ends_with('.')
        && !name.contains(char::is_whitespace)
}

/// Asking for one of these makes the owner delete or insert text (ICCCM side-effect targets).
#[cfg(any(target_os = "linux", test))]
const TARGETS_THAT_EDIT: &[&str] = &["DELETE", "INSERT_PROPERTY", "INSERT_SELECTION"];
/// These talk about the copy instead of holding it.
#[cfg(any(target_os = "linux", test))]
const TARGETS_ABOUT_THE_COPY: &[&str] = &["TARGETS", "MULTIPLE", "TIMESTAMP", "SAVE_TARGETS"];

#[cfg(any(target_os = "linux", test))]
pub(super) fn is_readable_target(name: &str) -> bool {
    !name.is_empty()
        && !TARGETS_THAT_EDIT.contains(&name)
        && !TARGETS_ABOUT_THE_COPY.contains(&name)
}

/// X11 refuses a reply over 16 MB, and the clipboard crate stops serving altogether on that refusal.
#[cfg(any(target_os = "linux", test))]
pub(super) fn fits_one_x11_reply(data: &[u8]) -> bool {
    const LARGEST_REPLY: usize = 16_000_000;
    data.len() <= LARGEST_REPLY
}

/// Handles to drawing objects, which Windows derives again from the bitmap bytes beside them.
#[cfg(any(target_os = "windows", test))]
const DRAWING_HANDLES: &[u32] = &[2, 3, 9, 14, 0x80, 0x82, 0x83, 0x8E];
/// Bookkeeping of the copying app's own OLE session, meaningless once its data is written back.
#[cfg(any(target_os = "windows", test))]
const OLE_SESSION_FORMATS: &[&str] = &["DataObject", "Ole Private Data"];

/// `registered_name` is empty for the formats Windows itself defines.
#[cfg(any(target_os = "windows", test))]
pub(super) fn holds_plain_bytes(format: u32, registered_name: &str) -> bool {
    let belongs_to_its_app = (0x200..=0x3FF).contains(&format);
    !belongs_to_its_app
        && !DRAWING_HANDLES.contains(&format)
        && !OLE_SESSION_FORMATS.contains(&registered_name)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn macos_writes_back_type_identifiers_and_never_legacy_names() {
        for name in [
            "public.html",
            "com.apple.webarchive",
            "dyn.ah62d4rv4gu8yc6durvwwaznwmuuha2",
        ] {
            assert!(is_uniform_type_identifier(name), "{name}");
        }
        for name in [
            "NSStringPboardType",
            "CorePasteboardFlavorType 0x75726C20",
            ".html",
        ] {
            assert!(!is_uniform_type_identifier(name), "{name}");
        }
    }

    #[test]
    fn reading_the_clipboard_never_asks_an_x11_app_to_edit_its_text() {
        for name in ["UTF8_STRING", "image/png", "text/uri-list"] {
            assert!(is_readable_target(name), "{name}");
        }
        for name in ["DELETE", "INSERT_SELECTION", "INSERT_PROPERTY", ""] {
            assert!(!is_readable_target(name), "{name}");
        }
    }

    /// Every app lists these, so counting them as formats would make a cleared clipboard look full.
    #[test]
    fn what_x11_says_about_a_copy_is_not_part_of_it() {
        for name in ["TARGETS", "MULTIPLE", "TIMESTAMP", "SAVE_TARGETS"] {
            assert!(!is_readable_target(name), "{name}");
        }
    }

    #[test]
    fn a_format_x11_cannot_serve_is_left_out() {
        assert!(fits_one_x11_reply(&[0; 1_000]));
        assert!(!fits_one_x11_reply(&vec![0; 17_000_000]));
    }

    #[test]
    fn windows_keeps_text_images_files_and_app_formats() {
        for (format, name) in [
            (13, ""),
            (8, ""),
            (17, ""),
            (15, ""),
            (0xC0F2, "HTML Format"),
            (0xC1A3, "PNG"),
        ] {
            assert!(holds_plain_bytes(format, name), "{format} {name}");
        }
    }

    #[test]
    fn windows_leaves_out_what_is_a_handle_and_not_bytes() {
        for (format, name) in [
            (2, ""),
            (3, ""),
            (14, ""),
            (0x201, ""),
            (0x300, ""),
            (0xC009, "DataObject"),
            (0xC013, "Ole Private Data"),
        ] {
            assert!(!holds_plain_bytes(format, name), "{format} {name}");
        }
    }
}
