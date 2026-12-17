import { Button } from "@ctrl-ui/react/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { DotIcon } from "@/components/ui/dot-icon";
import { SettingRow } from "@/features/settings/setting-row";
import type { Settings } from "@/lib/types";
import { useSetting, useSettingsStore } from "@/stores/settings-store";

export const SoundPicker = ({ disabled = false }: { disabled?: boolean }) => {
  const soundTheme = useSetting("sound_theme") ?? "marimba";
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const playTestSound = useSettingsStore((s) => s.playTestSound);
  const customSounds = useSettingsStore((s) => s.customSounds);
  const hasCustomSounds = customSounds.start && customSounds.stop;
  const soundOptions = [
    { label: "Marimba", value: "marimba" },
    ...(hasCustomSounds ? [{ label: "Custom", value: "custom" as const }] : []),
  ] satisfies { label: string; value: Settings["sound_theme"] }[];
  const playStartThenStop = async () => {
    await playTestSound("start");
    await playTestSound("stop");
  };
  return (
    <SettingRow
      description="Plays the start, then the stop."
      disabled={disabled}
      title="Sound"
    >
      <div className="flex items-center gap-3">
        <Button
          aria-label="Play the sound"
          disabled={disabled}
          iconOnly
          onClick={playStartThenStop}
          size="md"
          variant="ghost"
        >
          <DotIcon name="play" size={15} />
        </Button>
        <Select
          disabled={disabled}
          items={soundOptions}
          onValueChange={(value: Settings["sound_theme"]) =>
            updateSetting("sound_theme", value)
          }
          value={soundTheme}
        >
          <SelectTrigger aria-label="Sound">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {soundOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </SettingRow>
  );
};
