//! `<default-sink>.monitor` covers both real PulseAudio and PipeWire's `pipewire-pulse` shim.

use anyhow::{bail, Context, Result};
use log::{debug, warn};
use std::cell::OnceCell;
use std::rc::Rc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc;
use std::sync::Arc;
use std::thread;
use std::time::{Duration, Instant};

use libpulse_binding::{
    context::{Context as PaContext, FlagSet as CtxFlagSet, State as CtxState},
    def::BufferAttr,
    mainloop::standard::Mainloop,
    operation::State as QueryState,
    sample::{Format as SampleFormat, Spec as SampleSpec},
    stream::{FlagSet as StreamFlagSet, PeekResult, State as StreamState, Stream},
    time::MicroSeconds,
};

use super::SystemAudioCapture;
use crate::audio_toolkit::audio::FrameResampler;
use crate::audio_toolkit::constants::SAMPLE_RATE;

const NATIVE_SAMPLE_RATE: u32 = 48_000;
const SAMPLE_BYTES: usize = size_of::<f32>();
/// Also the longest a stop waits for the capture thread.
const LONGEST_STEP: MicroSeconds = MicroSeconds(100_000);
const SETUP_TIMEOUT: Duration = Duration::from_secs(5);

pub struct LinuxSystemCapture {
    shutdown: Arc<AtomicBool>,
    worker: Option<thread::JoinHandle<()>>,
}

impl LinuxSystemCapture {
    pub fn new() -> Result<Self> {
        Ok(Self {
            shutdown: Arc::new(AtomicBool::new(false)),
            worker: None,
        })
    }
}

impl SystemAudioCapture for LinuxSystemCapture {
    fn start(&mut self) -> Result<mpsc::Receiver<Vec<f32>>> {
        let (tx, rx) = mpsc::channel::<Vec<f32>>();
        let shutdown = self.shutdown.clone();
        shutdown.store(false, Ordering::SeqCst);

        let handle = thread::Builder::new()
            .name("pulse-monitor".into())
            .spawn(move || {
                if let Err(e) = capture_loop(tx, shutdown) {
                    warn!("PulseAudio monitor capture exited with error: {e:#}");
                }
            })
            .context("spawn pulse-monitor thread")?;

        self.worker = Some(handle);
        debug!("Linux system audio (PulseAudio monitor) capture started");
        Ok(rx)
    }

    fn stop(&mut self) -> Result<()> {
        self.shutdown.store(true, Ordering::SeqCst);
        if let Some(h) = self.worker.take() {
            let _ = h.join();
        }
        debug!("Linux system audio capture stopped");
        Ok(())
    }

    fn is_available() -> bool {
        // no cheap probe for Pulse/PipeWire — start() surfaces the real failure
        true
    }
}

pub fn is_available() -> bool {
    LinuxSystemCapture::is_available()
}

pub fn create() -> Result<Box<dyn SystemAudioCapture>> {
    Ok(Box::new(LinuxSystemCapture::new()?))
}

/// Echo calls the server from this one thread only, so a callback never meets a call still in progress.
struct PulseLoop {
    mainloop: Mainloop,
    shutdown: Arc<AtomicBool>,
}

impl PulseLoop {
    fn is_stopping(&self) -> bool {
        self.shutdown.load(Ordering::Relaxed)
    }

    /// Waits for the server at most one step, then handles what it sent.
    fn step(&mut self) -> Result<()> {
        self.mainloop
            .prepare(Some(LONGEST_STEP))
            .context("Pulse: prepare the main loop")?;
        self.mainloop.poll().context("Pulse: wait for the server")?;
        self.mainloop
            .dispatch()
            .context("Pulse: handle the server's answer")?;
        Ok(())
    }

    /// A server that never answers is an error, so the meeting can say the other side is missing.
    fn run_until(&mut self, mut is_done: impl FnMut() -> Result<bool>) -> Result<()> {
        let deadline = Instant::now() + SETUP_TIMEOUT;
        while !is_done()? {
            if self.is_stopping() {
                bail!("Pulse: stopped before the capture was ready");
            }
            if Instant::now() >= deadline {
                bail!("Pulse: the server did not answer in {SETUP_TIMEOUT:?}");
            }
            self.step()?;
        }
        Ok(())
    }
}

fn context_is_ready(context: &PaContext) -> Result<bool> {
    match context.get_state() {
        CtxState::Ready => Ok(true),
        CtxState::Failed | CtxState::Terminated => bail!("Pulse: no connection to the server"),
        _ => Ok(false),
    }
}

fn stream_is_ready(stream: &Stream) -> Result<bool> {
    match stream.get_state() {
        StreamState::Ready => Ok(true),
        StreamState::Failed | StreamState::Terminated => bail!("Pulse: the capture stream ended"),
        _ => Ok(false),
    }
}

/// What the computer plays, read back from the output it plays on.
fn default_monitor(pulse: &mut PulseLoop, context: &PaContext) -> Result<String> {
    let sink_name = Rc::new(OnceCell::new());
    let answered = sink_name.clone();
    let query = context.introspect().get_server_info(move |info| {
        if let Some(name) = info.default_sink_name.as_ref() {
            let _ = answered.set(name.to_string());
        }
    });
    pulse.run_until(|| Ok(query.get_state() != QueryState::Running))?;
    let sink_name = sink_name.get().context("Pulse: no default output")?;
    Ok(format!("{sink_name}.monitor"))
}

/// Left alone, the server hands recordings over in blocks of about two seconds.
fn capture_buffer() -> BufferAttr {
    let tenth_of_a_second = NATIVE_SAMPLE_RATE / 10 * SAMPLE_BYTES as u32;
    BufferAttr {
        maxlength: u32::MAX,
        tlength: u32::MAX,
        prebuf: u32::MAX,
        minreq: u32::MAX,
        fragsize: tenth_of_a_second,
    }
}

fn open_stream(pulse: &mut PulseLoop, context: &mut PaContext) -> Result<Stream> {
    let monitor = default_monitor(pulse, context)?;
    let spec = SampleSpec {
        format: SampleFormat::F32le,
        channels: 1,
        rate: NATIVE_SAMPLE_RATE,
    };
    let mut stream = Stream::new(context, "monitor-capture", &spec, None)
        .context("Pulse: create the capture stream")?;
    stream
        .connect_record(
            Some(&monitor),
            Some(&capture_buffer()),
            StreamFlagSet::ADJUST_LATENCY | StreamFlagSet::AUTO_TIMING_UPDATE,
        )
        .context("Pulse: connect the capture stream")?;
    pulse.run_until(|| stream_is_ready(&stream))?;
    Ok(stream)
}

fn samples_from(bytes: &[u8]) -> Vec<f32> {
    bytes
        .chunks_exact(SAMPLE_BYTES)
        .map(|sample| f32::from_le_bytes([sample[0], sample[1], sample[2], sample[3]]))
        .collect()
}

/// A hole is sound the server lost; silence in its place keeps the words after it on time.
fn read_waiting_samples(stream: &mut Stream) -> Result<Vec<f32>> {
    let mut samples = Vec::new();
    loop {
        match stream.peek().context("Pulse: read the capture stream")? {
            PeekResult::Empty => return Ok(samples),
            PeekResult::Hole(bytes) => samples.resize(samples.len() + bytes / SAMPLE_BYTES, 0.0),
            PeekResult::Data(bytes) => samples.extend(samples_from(bytes)),
        }
        stream.discard().context("Pulse: release the read block")?;
    }
}

fn capture_loop(tx: mpsc::Sender<Vec<f32>>, shutdown: Arc<AtomicBool>) -> Result<()> {
    let mainloop = Mainloop::new().context("Pulse: create the main loop")?;
    let mut pulse = PulseLoop { mainloop, shutdown };
    let mut context =
        PaContext::new(&pulse.mainloop, "Echo").context("Pulse: create the context")?;
    context
        .connect(None, CtxFlagSet::NOFLAGS, None)
        .context("Pulse: connect to the server")?;
    pulse.run_until(|| context_is_ready(&context))?;
    let mut stream = open_stream(&mut pulse, &mut context)?;
    let mut resampler = FrameResampler::new(
        NATIVE_SAMPLE_RATE as usize,
        SAMPLE_RATE,
        Duration::from_millis(100),
    );
    while !pulse.is_stopping() {
        pulse.step()?;
        stream_is_ready(&stream)?;
        resampler.push(&read_waiting_samples(&mut stream)?, |frame| {
            let _ = tx.send(frame.to_vec());
        });
    }
    Ok(())
}
