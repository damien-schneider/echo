//! WASAPI sends nothing while no app plays a sound, so the silence is read from its clock instead.

const UNITS_PER_SECOND: u64 = 10_000_000;
/// Packets never follow each other exactly: under 20 ms, nothing was missing.
const JITTER: u64 = UNITS_PER_SECOND / 50;

/// Where the sound written so far ends, in the 100 ns units of the packets' own clock.
pub(super) struct PacketClock {
    frames_per_second: u64,
    written_until: Option<u64>,
}

impl PacketClock {
    pub(super) fn new(frames_per_second: u32) -> Self {
        Self {
            frames_per_second: u64::from(frames_per_second),
            written_until: None,
        }
    }

    /// Frames of silence to write before this packet. `None` when Windows doubts its own timestamp.
    pub(super) fn silence_before(&mut self, timestamp: Option<u64>, frames: u64) -> u64 {
        let expected = self.written_until.or(timestamp);
        let missing = match (timestamp, expected) {
            (Some(timestamp), Some(expected)) => timestamp.saturating_sub(expected),
            _ => 0,
        };
        let silence = if missing < JITTER { 0 } else { missing };
        self.written_until = expected
            .map(|until| until + silence + frames * UNITS_PER_SECOND / self.frames_per_second);
        silence * self.frames_per_second / UNITS_PER_SECOND
    }
}

#[cfg(test)]
mod tests {
    use super::PacketClock;

    const TEN_MS: u64 = 100_000;
    const FRAMES: u64 = 480;

    #[test]
    fn a_pause_in_the_call_becomes_silence_of_the_same_length() {
        let mut clock = PacketClock::new(48_000);

        assert_eq!(clock.silence_before(Some(5_000_000), FRAMES), 0);
        assert_eq!(clock.silence_before(Some(5_000_000 + TEN_MS), FRAMES), 0);
        let after_three_seconds = 5_000_000 + 2 * TEN_MS + 30_000_000;
        assert_eq!(
            clock.silence_before(Some(after_three_seconds), FRAMES),
            3 * 48_000
        );
        assert_eq!(
            clock.silence_before(Some(after_three_seconds + TEN_MS), FRAMES),
            0
        );
    }

    #[test]
    fn packets_a_little_late_add_nothing_until_the_delay_is_real() {
        let mut clock = PacketClock::new(48_000);
        clock.silence_before(Some(0), FRAMES);

        let added: u64 = (1..=100)
            .map(|packet| clock.silence_before(Some(packet * (TEN_MS + 1_000)), FRAMES))
            .sum();

        // a hundred packets each 0.1 ms late are 10 ms behind: still under what counts
        assert_eq!(added, 0);
    }

    #[test]
    fn a_doubtful_timestamp_never_invents_silence() {
        let mut clock = PacketClock::new(48_000);
        clock.silence_before(Some(0), FRAMES);

        assert_eq!(clock.silence_before(None, FRAMES), 0);
        assert_eq!(clock.silence_before(Some(2 * TEN_MS), FRAMES), 0);
    }
}
