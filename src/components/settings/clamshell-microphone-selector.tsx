import { z } from "zod";
import { MicrophonePicker } from "@/components/settings/microphone-selector";
import { SettingRow } from "@/features/settings/setting-row";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { dataOr } from "@/lib/async/load-state";

const IsLaptopSchema = z.boolean();

/** Only laptops have a lid; elsewhere the row stays hidden. */
export const ClamshellMicrophoneSelector = () => {
  const { load } = useInvokeOnce("is_laptop", IsLaptopSchema);
  if (!dataOr(load, false)) {
    return null;
  }
  return (
    <SettingRow
      description="Echo switches to this microphone."
      title="When the lid is closed"
    >
      <MicrophonePicker
        label="Microphone when the lid is closed"
        setting="clamshell_microphone"
      />
    </SettingRow>
  );
};
