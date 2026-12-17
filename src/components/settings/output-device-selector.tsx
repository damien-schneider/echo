import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const SYSTEM_DEFAULT = "Default";

const deviceLabel = (name: string) =>
  name === SYSTEM_DEFAULT ? "System default" : name;

export const OutputDeviceSelector = ({
  disabled = false,
}: {
  disabled?: boolean;
}) => {
  const selected = useSetting("selected_output_device");
  const isUpdating = useIsSettingUpdating("selected_output_device");
  const isLoading = useSettingsStore((s) => s.isLoading);
  const outputDevices = useSettingsStore((s) => s.outputDevices);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const selectedName =
    !selected || selected === "default" ? SYSTEM_DEFAULT : selected;
  const items = outputDevices.map((device) => ({
    label: deviceLabel(device.name),
    value: device.name,
  }));
  const isEmpty = isLoading || items.length === 0;
  return (
    <SettingRow disabled={disabled} title="Play through">
      <Select
        disabled={disabled || isUpdating || isEmpty}
        items={items}
        onValueChange={(name: string) =>
          updateSetting("selected_output_device", name)
        }
        value={selectedName}
      >
        <SelectTrigger aria-label="Play through" className="max-w-60">
          <SelectValue placeholder={isLoading ? "Loading…" : "No speakers"} />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
};
