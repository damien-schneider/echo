import { pasteMethodOptions } from "@/features/dictate/paste/paste-methods";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import {
  MISSING_ABILITY,
  useSystemAbilities,
} from "@/hooks/use-system-abilities";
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
  const { canPaste } = useSystemAbilities();
  const options = pasteMethodOptions(getNormalizedOsPlatform(), canPaste);
  return (
    <ChoiceList
      description={canPaste ? undefined : MISSING_ABILITY.canPaste}
      disabled={updating || !canPaste}
      onValueChange={(method) => updateSetting("paste_method", method)}
      title="How text arrives"
      value={canPaste ? pasteMethod : "clipboard_only"}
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
