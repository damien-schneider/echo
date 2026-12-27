use anyhow::{Context, Result};
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::Path;
use tokio::process::Child;

use crate::features::polish::runtime::PolishRuntimeConfig;

/// A pid is reused after a reboot or a long uptime; a path changes with each AppImage launch and update.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
struct ProcessIdentity {
    pid: u32,
    started_at: u64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
struct ServerRecord {
    server: ProcessIdentity,
    owner: ProcessIdentity,
}

/// The next launch reads this record when this one ends without stopping its server.
pub(in crate::features::polish::runtime) fn tie_server_to_echo(server: &Child, record_path: &Path) {
    let Some(server_pid) = server.id() else {
        return;
    };
    if let Err(error) = write_record(record_path, server_pid, std::process::id()) {
        log::warn!("Could not record the Polish server process: {error:#}");
    }
}

fn write_record(record_path: &Path, server_pid: u32, owner_pid: u32) -> Result<()> {
    let record = ServerRecord {
        server: running_process(server_pid).context("The server has no start time")?,
        owner: running_process(owner_pid).context("Echo has no start time")?,
    };
    fs::write(record_path, serde_json::to_vec(&record)?)?;
    Ok(())
}

fn read_record(record_path: &Path) -> Option<ServerRecord> {
    serde_json::from_slice(&fs::read(record_path).ok()?).ok()
}

/// A crash or force quit runs no shutdown code, and the server it leaves keeps the model in memory.
pub(in crate::features::polish) fn stop_orphaned_server(config: &PolishRuntimeConfig) {
    let Some(record) = read_record(&config.server_record) else {
        return;
    };
    if !is_orphaned_server(record, running_process) {
        return;
    }
    log::warn!(
        "Stopping the Polish server a previous Echo left running (pid {})",
        record.server.pid
    );
    stop_process(record.server.pid);
    let _ = fs::remove_file(&config.server_record);
}

fn is_orphaned_server(
    record: ServerRecord,
    running_process: impl Fn(u32) -> Option<ProcessIdentity>,
) -> bool {
    let is_running = |process: ProcessIdentity| running_process(process.pid) == Some(process);
    !is_running(record.owner) && is_running(record.server)
}

fn running_process(pid: u32) -> Option<ProcessIdentity> {
    started_at(pid).map(|started_at| ProcessIdentity { pid, started_at })
}

/// Microseconds since 1970.
#[cfg(target_os = "macos")]
fn started_at(pid: u32) -> Option<u64> {
    let pid = libc::c_int::try_from(pid).ok()?;
    let mut info = std::mem::MaybeUninit::<libc::proc_bsdinfo>::uninit();
    let size = libc::c_int::try_from(size_of::<libc::proc_bsdinfo>()).ok()?;
    // SAFETY: the kernel writes at most `size` bytes into a buffer of that size.
    let written = unsafe {
        libc::proc_pidinfo(
            pid,
            libc::PROC_PIDTBSDINFO,
            0,
            info.as_mut_ptr().cast(),
            size,
        )
    };
    if written != size {
        return None;
    }
    // SAFETY: the kernel filled the whole struct.
    let info = unsafe { info.assume_init() };
    Some(info.pbi_start_tvsec * 1_000_000 + info.pbi_start_tvusec)
}

/// Clock ticks since the computer started.
#[cfg(not(target_os = "macos"))]
fn started_at(pid: u32) -> Option<u64> {
    start_ticks(&fs::read_to_string(format!("/proc/{pid}/stat")).ok()?)
}

/// The program name comes second, in brackets, and may hold spaces and brackets itself.
#[cfg(any(not(target_os = "macos"), test))]
fn start_ticks(stat: &str) -> Option<u64> {
    const START_TIME_AFTER_NAME: usize = 19;
    let (_, after_name) = stat.rsplit_once(')')?;
    after_name
        .split_whitespace()
        .nth(START_TIME_AFTER_NAME)?
        .parse()
        .ok()
}

fn stop_process(pid: u32) {
    let Ok(pid) = libc::pid_t::try_from(pid) else {
        return;
    };
    // SAFETY: kill takes two integers and touches no memory of this process.
    if unsafe { libc::kill(pid, libc::SIGKILL) } != 0 {
        log::warn!(
            "Could not stop the orphaned Polish server: {}",
            std::io::Error::last_os_error()
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::process::ExitStatusExt;
    use std::path::PathBuf;
    use std::process::Command;

    const SERVER: ProcessIdentity = ProcessIdentity {
        pid: 41,
        started_at: 5_000,
    };
    const ECHO: ProcessIdentity = ProcessIdentity {
        pid: 7,
        started_at: 4_000,
    };
    const ANOTHER_START: u64 = 90_000;

    fn is_orphan(running: &[ProcessIdentity]) -> bool {
        let record = ServerRecord {
            server: SERVER,
            owner: ECHO,
        };
        is_orphaned_server(record, |pid| {
            running.iter().copied().find(|process| process.pid == pid)
        })
    }

    #[test]
    fn a_server_whose_echo_is_still_running_is_left_alone() {
        assert!(!is_orphan(&[SERVER, ECHO]));
    }

    #[test]
    fn a_server_pid_now_used_by_another_program_is_left_alone() {
        assert!(!is_orphan(&[ProcessIdentity {
            started_at: ANOTHER_START,
            ..SERVER
        }]));
    }

    #[test]
    fn a_server_that_already_exited_is_left_alone() {
        assert!(!is_orphan(&[]));
    }

    #[test]
    fn another_process_reusing_the_dead_echos_pid_does_not_protect_the_server() {
        assert!(is_orphan(&[
            SERVER,
            ProcessIdentity {
                started_at: ANOTHER_START,
                ..ECHO
            }
        ]));
    }

    #[test]
    fn linux_start_time_is_read_after_a_program_name_with_spaces_and_brackets() {
        let stat = "4242 (llama (server) 1) S 1 4242 4242 0 -1 4194304 1 2 3 4 5 6 7 8 20 0 9 0 \
                    8675309 1000 200 18446744073709551615";

        assert_eq!(start_ticks(stat), Some(8_675_309));
    }

    #[test]
    fn the_next_launch_kills_the_server_a_dead_echo_left_running() {
        let directory = tempfile::tempdir().unwrap();
        let mut server = Command::new("/bin/sleep").arg("60").spawn().unwrap();
        let mut echo = Command::new("/bin/sleep").arg("60").spawn().unwrap();
        let config = PolishRuntimeConfig {
            server_path: PathBuf::from("/tmp/.mount_Echo-next-launch/llama-server"),
            working_directory: PathBuf::new(),
            model_path: PathBuf::new(),
            server_record: directory.path().join("polish-server.json"),
            server_log: PathBuf::new(),
        };
        write_record(&config.server_record, server.id(), echo.id()).unwrap();
        echo.kill().unwrap();
        echo.wait().unwrap();

        stop_orphaned_server(&config);

        assert_eq!(server.wait().unwrap().signal(), Some(libc::SIGKILL));
        assert!(!config.server_record.exists());
    }
}
