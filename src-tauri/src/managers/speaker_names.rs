//! Same names as `speakerNamer` in src/features/meetings/lib/speakers.ts, so an export reads like the app.

use std::collections::HashSet;

use crate::managers::meeting::MeetingSegment;

/// The number in a label the backend wrote ("Speaker n" on the mic, "Guest n" on the call); live lines have none.
fn default_label_number(label: &str) -> Option<&str> {
    let rest = label
        .strip_prefix("Speaker")
        .or_else(|| label.strip_prefix("Guest"))?;
    if rest.is_empty() {
        return Some("");
    }
    let number = rest.strip_prefix(' ')?;
    let is_number = !number.is_empty() && number.chars().all(|c| c.is_ascii_digit());
    is_number.then_some(number)
}

fn with_number(name: &str, number: &str) -> String {
    if number.is_empty() {
        name.to_string()
    } else {
        format!("{name} {number}")
    }
}

/// The lone mic voice is You, other voices Speaker n (room voices after the call's), renamed speakers keep their name.
pub(crate) struct SpeakerNames {
    several_mic_voices: bool,
    room_offset: u32,
}

impl SpeakerNames {
    pub(crate) fn of(segments: &[MeetingSegment]) -> Self {
        let mic_voices: HashSet<&str> = segments
            .iter()
            .filter(|segment| segment.audio_source == "mic")
            .map(|segment| segment.speaker_label.as_str())
            .collect();
        let room_offset = segments
            .iter()
            .filter(|segment| segment.audio_source != "mic")
            .filter_map(|segment| default_label_number(&segment.speaker_label))
            .filter_map(|number| number.parse::<u32>().ok())
            .max()
            .unwrap_or(0);
        Self {
            several_mic_voices: mic_voices.len() > 1,
            room_offset,
        }
    }

    pub(crate) fn name(&self, segment: &MeetingSegment) -> String {
        let Some(number) = default_label_number(&segment.speaker_label) else {
            return segment.speaker_label.clone();
        };
        if segment.audio_source != "mic" {
            return with_number("Speaker", number);
        }
        if !self.several_mic_voices {
            return "You".to_string();
        }
        match number.parse::<u32>() {
            Ok(n) => with_number("Speaker", &(self.room_offset + n).to_string()),
            Err(_) => with_number("Speaker", number),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::SpeakerNames;
    use crate::managers::meeting::MeetingSegment;

    fn line(source: &str, label: &str) -> MeetingSegment {
        MeetingSegment {
            id: 0,
            meeting_id: 1,
            speaker_label: label.to_string(),
            start_ms: 0,
            end_ms: 1_000,
            text: "…".to_string(),
            confidence: None,
            audio_source: source.to_string(),
        }
    }

    #[test]
    fn the_one_mic_voice_is_you_and_call_voices_are_speaker_n() {
        let names = SpeakerNames::of(&[
            line("mic", "Speaker 1"),
            line("system", "Guest 1"),
            line("system", "Guest 2"),
        ]);
        assert_eq!(names.name(&line("mic", "Speaker 1")), "You");
        assert_eq!(names.name(&line("system", "Guest 2")), "Speaker 2");
    }

    #[test]
    fn several_voices_in_the_room_are_numbered_after_the_call() {
        let names = SpeakerNames::of(&[
            line("mic", "Speaker 1"),
            line("mic", "Speaker 2"),
            line("system", "Guest 1"),
            line("system", "Guest 3"),
        ]);
        assert_eq!(names.name(&line("mic", "Speaker 2")), "Speaker 5");
        assert_eq!(names.name(&line("system", "Guest 3")), "Speaker 3");
    }

    #[test]
    fn several_voices_in_the_room_without_a_call_keep_their_number() {
        let names = SpeakerNames::of(&[line("mic", "Speaker 1"), line("mic", "Speaker 2")]);
        assert_eq!(names.name(&line("mic", "Speaker 2")), "Speaker 2");
    }

    #[test]
    fn a_name_someone_gave_is_kept() {
        let names = SpeakerNames::of(&[line("system", "Léa")]);
        assert_eq!(names.name(&line("system", "Léa")), "Léa");
        assert_eq!(names.name(&line("system", "Speakers")), "Speakers");
    }

    #[test]
    fn live_lines_without_a_number_are_read_too() {
        let names = SpeakerNames::of(&[line("mic", "Speaker")]);
        assert_eq!(names.name(&line("mic", "Speaker")), "You");
        assert_eq!(names.name(&line("system", "Guest")), "Speaker");
    }
}
