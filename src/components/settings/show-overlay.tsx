import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Section switch that shows or hides the island on screen. */
export const ShowIslandSwitch = () => {
  const isShown = (useSetting("overlay_position") ?? "edge") === "edge";
  const updating = useIsSettingUpdating("overlay_position");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <Switch
      aria-label="Show the island"
      checked={isShown}
      disabled={updating}
      onCheckedChange={(shown) =>
        updateSetting("overlay_position", shown ? "edge" : "none")
      }
    />
  );
};
