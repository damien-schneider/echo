use std::process::Command;

/// Echo has no console, so Windows opens one on screen for each console program it starts.
pub(crate) fn without_console_window(command: &mut Command) -> &mut Command {
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        use windows::Win32::System::Threading::CREATE_NO_WINDOW;

        command.creation_flags(CREATE_NO_WINDOW.0);
    }
    command
}
