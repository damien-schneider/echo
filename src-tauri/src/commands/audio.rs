use crate::audio_feedback;
use crate::audio_toolkit::audio::{list_input_devices, list_output_devices};
use crate::managers::audio::{AudioRecordingManager, MicrophoneMode};
use crate::settings;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tauri::{AppHandle, Manager};

#[derive(Serialize)]
pub struct CustomSounds {
    start: bool,
    stop: bool,
}

fn custom_sound_exists(app: &AppHandle, sound_type: &str) -> bool {
    app.path()
        .resolve(
            format!("custom_{}.wav", sound_type),
            tauri::path::BaseDirectory::AppData,
        )
        .is_ok_and(|path| path.exists())
}

/// The picker only offers the custom theme when both sounds exist; a theme switch holds to the same rule.
pub(crate) fn has_custom_sounds(app: &AppHandle) -> bool {
    custom_sound_exists(app, "start") && custom_sound_exists(app, "stop")
}

#[tauri::command]
pub fn check_custom_sounds(app: AppHandle) -> CustomSounds {
    CustomSounds {
        start: custom_sound_exists(&app, "start"),
        stop: custom_sound_exists(&app, "stop"),
    }
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct AudioDevice {
    pub index: String,
    pub name: String,
    pub is_default: bool,
}

#[tauri::command]
pub fn update_microphone_mode(app: AppHandle, always_on: bool) -> Result<(), String> {
    let new_mode = if always_on {
        MicrophoneMode::AlwaysOn
    } else {
        MicrophoneMode::OnDemand
    };

    app.state::<Arc<AudioRecordingManager>>()
        .update_mode(new_mode)
        .map_err(|e| format!("Failed to update microphone mode: {}", e))?;

    settings::update_settings(&app, |s| {
        s.always_on_microphone = always_on;
    });
    Ok(())
}

#[tauri::command]
pub fn get_microphone_mode(app: AppHandle) -> Result<bool, String> {
    let s = settings::get_settings(&app);
    Ok(s.always_on_microphone)
}

#[tauri::command]
pub fn get_available_microphones() -> Result<Vec<AudioDevice>, String> {
    let devices =
        list_input_devices().map_err(|e| format!("Failed to list audio devices: {}", e))?;

    let mut result = vec![AudioDevice {
        index: "default".to_string(),
        name: "Default".to_string(),
        is_default: true,
    }];

    result.extend(devices.into_iter().map(|d| AudioDevice {
        index: d.index,
        name: d.name,
        is_default: false, // The explicit default is handled separately
    }));

    Ok(result)
}

fn selected_microphone(stored: &mut settings::AppSettings) -> &mut Option<String> {
    &mut stored.selected_microphone
}

fn clamshell_microphone(stored: &mut settings::AppSettings) -> &mut Option<String> {
    &mut stored.clamshell_microphone
}

/// The recorder reads the device back from settings, so the choice is stored first and restored if it cannot apply.
fn switch_microphone(
    app: &AppHandle,
    slot: fn(&mut settings::AppSettings) -> &mut Option<String>,
    device_name: String,
) -> Result<(), String> {
    let chosen = (device_name != "default").then_some(device_name);
    let mut previous = None;
    settings::update_settings(app, |stored| {
        previous = std::mem::replace(slot(stored), chosen);
    });

    app.state::<Arc<AudioRecordingManager>>()
        .update_selected_device()
        .map_err(|error| {
            settings::update_settings(app, |stored| *slot(stored) = previous);
            format!("Failed to switch microphone: {error}")
        })
}

#[tauri::command]
pub fn set_selected_microphone(app: AppHandle, device_name: String) -> Result<(), String> {
    switch_microphone(&app, selected_microphone, device_name)
}

#[tauri::command]
pub fn set_clamshell_microphone(app: AppHandle, device_name: String) -> Result<(), String> {
    switch_microphone(&app, clamshell_microphone, device_name)
}

#[tauri::command]
pub fn get_selected_microphone(app: AppHandle) -> Result<String, String> {
    let s = settings::get_settings(&app);
    Ok(s.selected_microphone
        .unwrap_or_else(|| "default".to_string()))
}

#[tauri::command]
pub fn get_clamshell_microphone(app: AppHandle) -> Result<String, String> {
    let s = settings::get_settings(&app);
    Ok(s.clamshell_microphone
        .unwrap_or_else(|| "default".to_string()))
}

#[tauri::command]
pub fn get_available_output_devices() -> Result<Vec<AudioDevice>, String> {
    let devices =
        list_output_devices().map_err(|e| format!("Failed to list output devices: {}", e))?;

    let mut result = vec![AudioDevice {
        index: "default".to_string(),
        name: "Default".to_string(),
        is_default: true,
    }];

    result.extend(devices.into_iter().map(|d| AudioDevice {
        index: d.index,
        name: d.name,
        is_default: false, // The explicit default is handled separately
    }));

    Ok(result)
}

#[tauri::command]
pub fn set_selected_output_device(app: AppHandle, device_name: String) -> Result<(), String> {
    settings::update_settings(&app, |s| {
        s.selected_output_device = if device_name == "default" {
            None
        } else {
            Some(device_name.clone())
        };
    });
    Ok(())
}

#[tauri::command]
pub fn get_selected_output_device(app: AppHandle) -> Result<String, String> {
    let s = settings::get_settings(&app);
    Ok(s.selected_output_device
        .unwrap_or_else(|| "default".to_string()))
}

#[tauri::command]
pub fn play_test_sound(app: AppHandle, sound_type: String) {
    let sound = match sound_type.as_str() {
        "start" => audio_feedback::SoundType::Start,
        "stop" => audio_feedback::SoundType::Stop,
        _ => {
            log::warn!("Unknown sound type: {}", sound_type);
            return;
        }
    };
    audio_feedback::play_test_sound(&app, sound);
}

/// macOS mic TCC state: only `not_determined` can still show a system prompt.
#[cfg(target_os = "macos")]
pub(crate) fn microphone_permission_status() -> &'static str {
    use objc2::msg_send;
    use objc2_foundation::NSString;
    unsafe {
        let cls = objc2::class!(AVCaptureDevice);
        let av_media_type = NSString::from_str("soun");
        let status: i32 = msg_send![cls, authorizationStatusForMediaType: &*av_media_type];
        match status {
            3 => "authorized",
            2 => "denied",
            _ => "not_determined",
        }
    }
}

/// Linux has no switch to read, so a refusal there only shows when the device opens.
#[cfg(not(any(target_os = "macos", target_os = "windows")))]
pub(crate) fn microphone_permission_status() -> &'static str {
    "authorized"
}

/// Windows never asks a desktop app: three switches in Settings answer for every one of them.
#[cfg(target_os = "windows")]
pub(crate) fn microphone_permission_status() -> &'static str {
    use windows::core::{w, PCWSTR};
    use windows::Win32::System::Registry::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};

    const EVERY_APP: PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone");
    const DESKTOP_APPS: PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone\\NonPackaged");
    status_from_consents(&[
        read_consent(HKEY_LOCAL_MACHINE, EVERY_APP),
        read_consent(HKEY_CURRENT_USER, EVERY_APP),
        read_consent(HKEY_CURRENT_USER, DESKTOP_APPS),
    ])
}

#[cfg(target_os = "windows")]
fn read_consent(
    root: windows::Win32::System::Registry::HKEY,
    key: windows::core::PCWSTR,
) -> Option<String> {
    use windows::core::w;
    use windows::Win32::System::Registry::{RegGetValueW, RRF_RT_REG_SZ};

    let mut text = [0u16; 32];
    let mut size = std::mem::size_of_val(&text) as u32;
    let read = unsafe {
        RegGetValueW(
            root,
            key,
            w!("Value"),
            RRF_RT_REG_SZ,
            None,
            Some(text.as_mut_ptr().cast()),
            Some(&mut size),
        )
    };
    let letters = text.iter().take_while(|&&unit| unit != 0).copied();
    read.is_ok()
        .then(|| String::from_utf16_lossy(&letters.collect::<Vec<_>>()))
}

/// A switch never touched has no value, and Windows lets the app through.
#[cfg(any(target_os = "windows", test))]
fn status_from_consents(consents: &[Option<String>]) -> &'static str {
    if consents.iter().flatten().any(|consent| consent == "Deny") {
        "denied"
    } else {
        "authorized"
    }
}

#[tauri::command]
pub fn get_microphone_permission_status() -> &'static str {
    microphone_permission_status()
}

fn microphone_settings_url(os: &str) -> Option<&'static str> {
    match os {
        "macos" => {
            Some("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone")
        }
        "windows" => Some("ms-settings:privacy-microphone"),
        _ => None,
    }
}

#[tauri::command]
pub fn open_microphone_settings(app: AppHandle) -> Result<(), String> {
    let url = microphone_settings_url(std::env::consts::OS)
        .ok_or("This system has no microphone page to open")?;
    crate::commands::opening::open_link(&app, url)
        .map_err(|e| format!("Failed to open Microphone settings: {e:#}"))
}

#[cfg(test)]
mod tests {
    use super::{microphone_settings_url, status_from_consents};

    fn consents(values: [Option<&str>; 3]) -> [Option<String>; 3] {
        values.map(|value| value.map(str::to_string))
    }

    #[test]
    fn one_switch_turned_off_blocks_the_microphone() {
        for blocked in [
            [Some("Deny"), Some("Allow"), Some("Allow")],
            [Some("Allow"), Some("Deny"), Some("Allow")],
            [Some("Allow"), Some("Allow"), Some("Deny")],
            [None, None, Some("Deny")],
        ] {
            assert_eq!(status_from_consents(&consents(blocked)), "denied");
        }
    }

    #[test]
    fn switches_left_on_or_never_touched_let_the_microphone_through() {
        for open in [[Some("Allow"); 3], [None; 3]] {
            assert_eq!(status_from_consents(&consents(open)), "authorized");
        }
    }

    #[test]
    fn each_system_opens_its_own_microphone_page() {
        assert_eq!(
            microphone_settings_url("macos"),
            Some("x-apple.systempreferences:com.apple.preference.security?Privacy_Microphone")
        );
        assert_eq!(
            microphone_settings_url("windows"),
            Some("ms-settings:privacy-microphone")
        );
        assert_eq!(microphone_settings_url("linux"), None);
    }
}
