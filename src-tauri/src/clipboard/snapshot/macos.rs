use anyhow::{bail, Context, Result};
use objc2::rc::{autoreleasepool, Retained};
use objc2::runtime::ProtocolObject;
use objc2_app_kit::{NSPasteboard, NSPasteboardItem, NSPasteboardWriting};
use objc2_foundation::{NSArray, NSData, NSString};
use std::time::Instant;

use super::format_rules::is_uniform_type_identifier;
use super::{readable_formats, ClipboardItem};

pub(super) fn copied_items(deadline: Instant) -> Result<Vec<ClipboardItem>> {
    autoreleasepool(|_| items_of(&NSPasteboard::generalPasteboard(), deadline))
}

pub(super) fn copy_items(items: &[ClipboardItem]) -> Result<()> {
    autoreleasepool(|_| write_items(&NSPasteboard::generalPasteboard(), items))
}

fn items_of(pasteboard: &NSPasteboard, deadline: Instant) -> Result<Vec<ClipboardItem>> {
    let items = pasteboard
        .pasteboardItems()
        .context("macOS would not hand over the clipboard")?;
    let mut items = items
        .iter()
        .map(|item| formats_of(&item, deadline))
        .collect::<Result<Vec<_>>>()?;
    items.retain(|formats| !formats.is_empty());
    Ok(items)
}

fn formats_of(item: &NSPasteboardItem, deadline: Instant) -> Result<ClipboardItem> {
    readable_formats(
        item.types()
            .iter()
            .map(|name| name.to_string())
            .filter(|name| is_uniform_type_identifier(name)),
        deadline,
        |name| {
            let data = item.dataForType(&NSString::from_str(name));
            Ok(data.map(|data| data.to_vec()))
        },
    )
}

fn write_items(pasteboard: &NSPasteboard, items: &[ClipboardItem]) -> Result<()> {
    pasteboard.clearContents();
    if items.is_empty() {
        return Ok(());
    }
    let items: Vec<_> = items.iter().map(pasteboard_item).collect();
    if !pasteboard.writeObjects(&NSArray::from_retained_slice(&items)) {
        bail!("macOS refused what was copied before");
    }
    Ok(())
}

fn pasteboard_item(formats: &ClipboardItem) -> Retained<ProtocolObject<dyn NSPasteboardWriting>> {
    let item = NSPasteboardItem::new();
    for format in formats {
        item.setData_forType(
            &NSData::with_bytes(&format.data),
            &NSString::from_str(&format.name),
        );
    }
    ProtocolObject::from_retained(item)
}

#[cfg(test)]
mod tests {
    use super::super::ClipboardFormat;
    use super::*;
    use std::time::Duration;

    fn format(name: &str, data: &[u8]) -> ClipboardFormat {
        ClipboardFormat {
            name: name.to_string(),
            data: data.to_vec(),
        }
    }

    /// A named pasteboard, so a test never touches what the developer has copied.
    fn after_a_paste(test_name: &str, copied: &[ClipboardItem]) -> Vec<ClipboardItem> {
        let name = NSString::from_str(&format!("echo.tests.snapshot.{test_name}"));
        let clipboard = NSPasteboard::pasteboardWithName(&name);
        write_items(&clipboard, copied).expect("the test clipboard is filled");

        let deadline = Instant::now() + Duration::from_secs(5);
        let before = items_of(&clipboard, deadline).expect("the copy is read");
        let dictation = format("public.utf8-plain-text", b"dictated words");
        write_items(&clipboard, &[vec![dictation]]).expect("the dictation is written");
        write_items(&clipboard, &before).expect("the copy is put back");

        items_of(&clipboard, deadline).expect("the clipboard is read again")
    }

    #[test]
    fn a_copied_image_is_still_there_after_a_paste() {
        let image = vec![
            format("public.png", &[0x89, 0x50, 0x4E, 0x47]),
            format("com.example.layers", b"layers"),
        ];

        assert_eq!(after_a_paste("image", &[image.clone()]), [image]);
    }

    #[test]
    fn every_file_copied_together_is_still_there_after_a_paste() {
        let files = [
            vec![format("public.file-url", b"file:///tmp/one.txt")],
            vec![format("public.file-url", b"file:///tmp/two.txt")],
        ];

        assert_eq!(after_a_paste("files", &files), files);
    }

    #[test]
    fn an_empty_clipboard_is_empty_again_after_a_paste() {
        assert!(after_a_paste("empty", &[]).is_empty());
    }
}
