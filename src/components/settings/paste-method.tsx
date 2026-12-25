import { pasteMethodOptions } from "@/features/dictate/paste/paste-methods";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import { useIsWayland } from "@/features/shortcuts/recording/shortcut-wayland";
import { getNormalizedOsPlatform } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export const PasteMethodSetting = () => {
  const pasteMethod = useSettingOrDefault("paste_method");
  const updating = useIsSettingUpdating("paste_method");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const isWayland = useIsWayland();
  const options = pasteMethodOptions(getNormalizedOsPlatform(), isWayland);
  return (
    <ChoiceList
      description={
        isWayland
          ? "Wayland can’t paste for Echo: the text waits on your clipboard."
          : undefined
      }
      disabled={updating || isWayland}
      onValueChange={(method) => updateSetting("paste_method", method)}
      title="How text arrives"
      value={isWayland ? "clipboard_only" : pasteMethod}
    >
      {options.map((option) => (
        <ChoiceRow
          description={option.description}
          key={option.value}
          title={option.label}
          value={option.value}
        />
      ))}
    </ChoiceList>
  );
};
