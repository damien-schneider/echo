use anyhow::{Context, Result};
use tauri::AppHandle;

use crate::settings::{self, SoundTheme};

/// The custom theme without its files plays nothing at all.
fn next_sound_theme(current: SoundTheme, has_custom_sounds: bool) -> Option<SoundTheme> {
    match current {
        SoundTheme::Marimba if has_custom_sounds => Some(SoundTheme::Custom),
        SoundTheme::Marimba => None,
        SoundTheme::Custom => Some(SoundTheme::Marimba),
    }
}

/// Gives back the name of the theme now playing.
pub(super) fn cycle_feedback_sounds(app: &AppHandle) -> Result<&'static str> {
    let next_theme = next_sound_theme(
        settings::get_settings(app).sound_theme,
        crate::commands::audio::has_custom_sounds(app),
    )
    .context("add custom sounds in General › Sounds first")?;
    settings::update_settings(app, |s| {
        s.sound_theme = next_theme;
    });
    Ok(match next_theme {
        SoundTheme::Marimba => "Marimba",
        SoundTheme::Custom => "Custom",
    })
}

#[cfg(test)]
mod tests {
    use super::next_sound_theme;
    use crate::settings::SoundTheme;

    #[test]
    fn without_custom_sounds_the_theme_is_not_switched_to_silence() {
        assert_eq!(next_sound_theme(SoundTheme::Marimba, false), None);
    }

    #[test]
    fn the_theme_cycles_between_marimba_and_the_users_own_sounds() {
        assert_eq!(
            next_sound_theme(SoundTheme::Marimba, true),
            Some(SoundTheme::Custom)
        );
        assert_eq!(
            next_sound_theme(SoundTheme::Custom, true),
            Some(SoundTheme::Marimba)
        );
        assert_eq!(
            next_sound_theme(SoundTheme::Custom, false),
            Some(SoundTheme::Marimba)
        );
    }
}
