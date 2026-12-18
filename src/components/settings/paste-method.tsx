import { useIsWayland } from "@/components/settings/shortcut-wayland";
import { DotIcon } from "@/components/ui/dot-icon";
import { ChoiceGroup, ChoiceItem } from "@/features/controls/choice-group";
import {
  type PasteMethodOption,
  pasteMethodOptions,
} from "@/features/dictate/paste/paste-methods";
import {
  INFO_LIST_CLASS,
  INFO_ROW_CLASS,
} from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { PasteMethod } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

const MethodRow = ({
  chosen,
  option,
}: {
  chosen: boolean;
  option: PasteMethodOption;
}) => (
  <ChoiceItem
    className={cn("flex items-center gap-3 rounded-2xl", INFO_ROW_CLASS)}
    value={option.value}
  >
    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
      <span
        className={cn(
          "type-row-label transition-colors duration-(--e-dur-2) ease-(--e-ease-out)",
          chosen ? "text-e-fg-1" : "text-e-fg-2"
        )}
      >
        {option.label}
      </span>
      <span className="type-row-desc text-e-fg-3">{option.description}</span>
    </span>
    <DotIcon
      className={cn(
        "shrink-0 text-e-lit drop-shadow-[0_0_3px_var(--e-glow-1)] transition-[opacity,scale] duration-(--e-dur-2) ease-(--e-ease-out)",
        !chosen && "scale-75 opacity-0"
      )}
      name="check"
      size={16}
    />
  </ChoiceItem>
);

/** "How text arrives": paste, type it out, or copy only. */
export const PasteMethodSetting = () => {
  const pasteMethod = useSettingOrDefault("paste_method");
  const updating = useIsSettingUpdating("paste_method");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const isWayland = useIsWayland();
  const options = pasteMethodOptions(getNormalizedOsPlatform(), isWayland);
  const chosen = isWayland ? "clipboard_only" : pasteMethod;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        description={
          isWayland
            ? "Wayland can’t paste for Echo: the text waits on your clipboard."
            : "Echo puts the text where your cursor is."
        }
        title="How text arrives"
      />
      <ChoiceGroup<PasteMethod>
        className={INFO_LIST_CLASS}
        disabled={updating || isWayland}
        label="How text arrives"
        onChange={(method) => updateSetting("paste_method", method)}
        value={chosen}
      >
        {options.map((option) => (
          <MethodRow
            chosen={option.value === chosen}
            key={option.value}
            option={option}
          />
        ))}
      </ChoiceGroup>
    </div>
  );
};
