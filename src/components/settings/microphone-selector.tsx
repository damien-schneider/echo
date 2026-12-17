import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { InputLevelDots } from "@/features/dictate/record/input-level-dots";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsActions,
  useSettingsStore,
} from "@/stores/settings-store";

type MicrophoneSetting = "selected_microphone" | "clamshell_microphone";

interface MicrophonePickerProps {
  label: string;
  setting: MicrophoneSetting;
}

const shownDevice = (stored: string | null | undefined) =>
  !stored || stored === "default" ? "Default" : stored;

/** Device picker for a microphone setting; the list refreshes each time it opens. */
export function MicrophonePicker({ label, setting }: MicrophonePickerProps) {
  const stored = useSetting(setting);
  const isUpdating = useIsSettingUpdating(setting);
  const isLoading = useSettingsStore((s) => s.isLoading);
  const audioDevices = useSettingsStore((s) => s.audioDevices);
  const refreshAudioDevices = useSettingsStore((s) => s.refreshAudioDevices);
  const { updateSetting } = useSettingsActions();
  return (
    <Select
      disabled={isUpdating || isLoading || audioDevices.length === 0}
      onOpenChange={(open) => {
        if (open) {
          refreshAudioDevices();
        }
      }}
      onValueChange={(device) => updateSetting(setting, device)}
      value={shownDevice(stored)}
    >
      <SelectTrigger aria-label={label} className="min-w-0 max-w-64">
        <SelectValue placeholder="Loading…" />
      </SelectTrigger>
      <SelectContent>
        {audioDevices.map((device) => (
          <SelectItem key={device.name} value={device.name}>
            {device.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface MicrophoneSelectorProps {
  description?: string;
  /** Live input dots beside the picker (they move while the microphone is open). */
  showLevel?: boolean;
  title?: string;
}

export const MicrophoneSelector = ({
  title = "Microphone",
  description,
  showLevel = false,
}: MicrophoneSelectorProps) => (
  <SettingRow description={description} title={title}>
    <div className="flex items-center gap-4">
      {showLevel ? <InputLevelDots /> : null}
      <MicrophonePicker label="Microphone" setting="selected_microphone" />
    </div>
  </SettingRow>
);
