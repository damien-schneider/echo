import { RecordingSoundsSwitch } from "@/components/settings/audio-feedback";
import { MuteWhileRecording } from "@/components/settings/mute-while-recording";
import { OutputDeviceSelector } from "@/components/settings/output-device-selector";
import { SoundPicker } from "@/components/settings/sound-picker";
import { VolumeSlider } from "@/components/settings/volume-slider";
import { SettingsSection } from "@/features/settings/settings-section";
import { useSetting } from "@/stores/settings-store";

export function SoundsPage() {
  const soundsOff = useSetting("audio_feedback") !== true;
  return (
    <>
      <SettingsSection
        action={<RecordingSoundsSwitch />}
        description="A short sound when recording starts and when it stops."
        title="Recording sounds"
      >
        <SoundPicker disabled={soundsOff} />
        <VolumeSlider disabled={soundsOff} />
        <OutputDeviceSelector disabled={soundsOff} />
      </SettingsSection>
      <SettingsSection title="While Echo records">
        <MuteWhileRecording />
      </SettingsSection>
    </>
  );
}
