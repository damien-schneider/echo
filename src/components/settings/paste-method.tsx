import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { pasteMethodOptions } from "@/features/dictate/paste/paste-methods";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import { getNormalizedOsPlatform } from "@/lib/os";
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

/** "How text arrives": paste, type it out, or copy only. */
export const PasteMethodSetting = () => {
  const pasteMethod = useSetting("paste_method") ?? "ctrl_v";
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
