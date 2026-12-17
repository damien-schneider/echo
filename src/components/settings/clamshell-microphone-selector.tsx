import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { MicrophonePicker } from "@/components/settings/microphone-selector";
import { SettingRow } from "@/features/settings/setting-row";

/** Only laptops have a lid; elsewhere the row stays hidden. */
export const ClamshellMicrophoneSelector = () => {
  const [isLaptop, setIsLaptop] = useState(false);
  useEffect(() => {
    invoke<boolean>("is_laptop")
      .then((laptop) => setIsLaptop(laptop === true))
      .catch(() => setIsLaptop(false));
  }, []);
  if (!isLaptop) {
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
