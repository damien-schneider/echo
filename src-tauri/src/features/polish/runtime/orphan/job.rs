use anyhow::{Context, Result};
use std::os::windows::io::{AsRawHandle, FromRawHandle, OwnedHandle, RawHandle};
use std::path::Path;
use std::sync::OnceLock;
use tokio::process::Child;
use windows::core::PCWSTR;
use windows::Win32::Foundation::HANDLE;
use windows::Win32::System::JobObjects::{
    AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
    SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
    JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
};

/// Never closed by Echo: Windows closes it when Echo ends, a crash included, and stops the server.
static HELD_UNTIL_ECHO_ENDS: OnceLock<OwnedHandle> = OnceLock::new();

/// A server that outlives Echo locks the files an installer replaces.
pub(in crate::features::polish::runtime) fn tie_server_to_echo(
    server: &Child,
    _record_path: &Path,
) {
    let Some(server) = server.raw_handle() else {
        return;
    };
    let tied = job_of_this_launch().and_then(|job| add_to_job(job, server));
    if let Err(error) = tied {
        log::warn!("The Polish server could outlive a crash of Echo: {error:#}");
    }
}

fn job_of_this_launch() -> Result<&'static OwnedHandle> {
    if let Some(job) = HELD_UNTIL_ECHO_ENDS.get() {
        return Ok(job);
    }
    let job = job_that_stops_its_processes_on_close()?;
    Ok(HELD_UNTIL_ECHO_ENDS.get_or_init(|| job))
}

fn job_that_stops_its_processes_on_close() -> Result<OwnedHandle> {
    let mut limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
    limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
    let limits_size = u32::try_from(size_of_val(&limits))?;
    // SAFETY: the handle is new and has no other owner; `limits` outlives the call that reads it.
    unsafe {
        let job = CreateJobObjectW(None, PCWSTR::null()).context("Failed to create a job")?;
        let job = OwnedHandle::from_raw_handle(job.0);
        SetInformationJobObject(
            HANDLE(job.as_raw_handle()),
            JobObjectExtendedLimitInformation,
            (&raw const limits).cast(),
            limits_size,
        )
        .context("Failed to set the limits of a job")?;
        Ok(job)
    }
}

fn add_to_job(job: &OwnedHandle, process: RawHandle) -> Result<()> {
    // SAFETY: the callers own both handles for the whole call.
    unsafe { AssignProcessToJobObject(HANDLE(job.as_raw_handle()), HANDLE(process)) }
        .context("Failed to add a process to a job")
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process::{Command, Stdio};
    use std::time::{Duration, Instant};

    #[test]
    fn a_process_ends_when_the_last_handle_of_its_job_closes() {
        let mut server = Command::new("ping")
            .args(["-n", "60", "127.0.0.1"])
            .stdout(Stdio::null())
            .spawn()
            .unwrap();
        let started = Instant::now();
        let job = job_that_stops_its_processes_on_close().unwrap();
        add_to_job(&job, server.as_raw_handle()).unwrap();

        drop(job);
        server.wait().unwrap();

        assert!(started.elapsed() < Duration::from_secs(30));
    }
}
