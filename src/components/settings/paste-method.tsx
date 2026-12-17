import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  type PasteMethodOption,
  pasteMethodOptions,
} from "@/features/dictate/paste/paste-methods";
import { SettingsSection } from "@/features/settings/settings-section";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { PasteMethod } from "@/lib/types";
import { cn } from "@/lib/utils";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const useIsWayland = () => {
  const [isWayland, setIsWayland] = useState(false);
  useEffect(() => {
    invoke<boolean>("is_wayland_session")
      .then((wayland) => setIsWayland(wayland === true))
      .catch(() => setIsWayland(false));
  }, []);
  return isWayland;
};

const MethodRow = ({
  chosen,
  option,
}: {
  chosen: boolean;
  option: PasteMethodOption;
}) => (
  <Radio.Root
    className="flex cursor-pointer items-center gap-3 rounded-2xl px-1 py-[13px] outline-none focus-visible:ring-2 focus-visible:ring-e-edge-strong data-disabled:cursor-default"
    render={<div />}
    value={option.value}
  >
    <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
      <span
        className={cn("type-row-label", chosen ? "text-e-fg-1" : "text-e-fg-2")}
      >
        {option.label}
      </span>
      <span className="type-row-desc text-e-fg-3">{option.description}</span>
    </span>
    {chosen ? (
      <DotIcon
        className="text-e-lit drop-shadow-[0_0_3px_var(--e-glow-1)]"
        name="check"
        size={16}
      />
    ) : (
      <span className="size-4" />
    )}
  </Radio.Root>
);

/** "How text arrives": paste, type it out, or copy only. */
export const PasteMethodSetting = () => {
  const pasteMethod = useSetting("paste_method") ?? "ctrl_v";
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
      <RadioGroup
        aria-label="How text arrives"
        className="flex flex-col px-5 py-1"
        disabled={updating || isWayland}
        onValueChange={(method: PasteMethod) =>
          updateSetting("paste_method", method)
        }
        value={chosen}
      >
        {options.map((option) => (
          <MethodRow
            chosen={option.value === chosen}
            key={option.value}
            option={option}
          />
        ))}
      </RadioGroup>
    </div>
  );
};
