use super::super::*;
use crate::clipboard::snapshot::ClipboardFormat;
use crate::paste_promise::{Fetcher, Receipt};
use std::sync::atomic::AtomicUsize;
use tokio::sync::oneshot;

#[derive(Clone, Default)]
pub(super) struct ClipboardFaults {
    /// Leading `read_text` failures, standing in for a pasteboard caught mid-write.
    pub(super) unreadable_reads: usize,
    pub(super) restore_fails: bool,
}

#[derive(Clone)]
pub(super) struct FakeClipboard {
    current: Arc<Mutex<Vec<ClipboardFormat>>>,
    faults: ClipboardFaults,
    reads: Arc<AtomicUsize>,
    receipt: Arc<Mutex<Option<oneshot::Sender<Receipt>>>>,
}

impl FakeClipboard {
    pub(super) fn with_text(text: &str, faults: ClipboardFaults) -> Self {
        Self {
            current: Arc::new(Mutex::new(vec![format("text", text.as_bytes())])),
            faults,
            reads: Arc::new(AtomicUsize::new(0)),
            receipt: Arc::default(),
        }
    }

    pub(super) fn answer_copy(&self, selection: &str, metadata: Option<&str>) -> Result<()> {
        self.write_text(selection)?;
        if let Some(metadata) = metadata {
            self.add_format(ZED_COPY_METADATA, metadata.as_bytes());
        }
        Ok(())
    }

    pub(super) fn add_format(&self, name: &str, data: &[u8]) {
        self.current.lock().unwrap().push(format(name, data));
    }

    pub(super) fn current(&self) -> Vec<ClipboardFormat> {
        self.current.lock().unwrap().clone()
    }

    fn holds(&self, text: &str) -> bool {
        self.read_format("text").as_deref() == Some(text.as_bytes())
    }

    pub(super) fn read_by_an_app(&self) -> Result<String> {
        if let Some(receipt) = self.receipt.lock().unwrap().take() {
            let _ = receipt.send(Receipt {
                at: std::time::Instant::now(),
                by: Fetcher::Unknown,
            });
        }
        self.read_text()
    }
}

impl ClipboardPort for FakeClipboard {
    fn snapshot(&self) -> Result<ClipboardSnapshot> {
        Ok(ClipboardSnapshot {
            items: vec![self.current()],
        })
    }

    fn read_text(&self) -> Result<String> {
        if self.reads.fetch_add(1, Ordering::SeqCst) < self.faults.unreadable_reads {
            anyhow::bail!("clipboard holds no text");
        }
        Ok(self
            .read_format("text")
            .map(|text| String::from_utf8_lossy(&text).to_string())
            .unwrap_or_default())
    }

    fn read_format(&self, name: &str) -> Option<Vec<u8>> {
        let current = self.current.lock().unwrap();
        let format = current.iter().find(|format| format.name == name);
        format.map(|format| format.data.clone())
    }

    fn write_text(&self, text: &str) -> Result<()> {
        *self.current.lock().unwrap() = vec![format("text", text.as_bytes())];
        Ok(())
    }

    fn offer_text(&self, text: &str) -> Result<Offer> {
        self.write_text(text)?;
        let (receipt, received) = oneshot::channel();
        *self.receipt.lock().unwrap() = Some(receipt);
        let (clipboard, offered) = (self.clone(), text.to_string());
        Ok(Offer::watched_by_test(received, move || {
            clipboard.holds(&offered)
        }))
    }

    fn restore(&self, snapshot: &ClipboardSnapshot) -> Result<()> {
        if self.faults.restore_fails {
            anyhow::bail!("clipboard restore was rejected");
        }
        *self.current.lock().unwrap() = snapshot.items.concat();
        Ok(())
    }
}

fn format(name: &str, data: &[u8]) -> ClipboardFormat {
    ClipboardFormat {
        name: name.to_string(),
        data: data.to_vec(),
    }
}
