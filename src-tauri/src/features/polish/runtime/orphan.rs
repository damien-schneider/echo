#[cfg(windows)]
mod job;
#[cfg(unix)]
mod record;

#[cfg(windows)]
pub(super) use job::tie_server_to_echo;
#[cfg(unix)]
pub(in crate::features::polish) use record::stop_orphaned_server;
#[cfg(unix)]
pub(super) use record::tie_server_to_echo;

/// Windows ends the server with Echo, so a launch never finds one left over.
#[cfg(windows)]
pub(in crate::features::polish) fn stop_orphaned_server(_config: &super::PolishRuntimeConfig) {}
