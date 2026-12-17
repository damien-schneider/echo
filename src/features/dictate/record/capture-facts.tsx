import { startedWithFact } from "@/features/dictate/record/shortcut-keys";
import { FactList } from "@/features/settings/fact-list";
import { useDictateKeys } from "@/features/shortcuts/use-dictate-keys";
import { useSetting, useSettingsStore } from "@/stores/settings-store";

const useMicrophoneName = () => {
  const selected = useSetting("selected_microphone");
  const devices = useSettingsStore((state) => state.audioDevices);
  if (selected && selected !== "Default" && selected !== "default") {
    return selected;
  }
  return (
    devices.find((device) => device.is_default && device.index !== "default")
      ?.name ?? "System default"
  );
};

/** How a dictation starts and ends with the current settings. */
export function CaptureFacts() {
  const keys = useDictateKeys();
  const holdToTalk = useSetting("push_to_talk") === true;
  const microphone = useMicrophoneName();
  const shortcut = keys.join(" ");
  return (
    <FactList
      facts={[
        {
          name: "Started with",
          value:
            keys.length > 0
              ? startedWithFact(keys, holdToTalk)
              : "No shortcut set",
        },
        { name: "Microphone", value: microphone },
        {
          name: "Sent after",
          value: holdToTalk
            ? "You let go of the keys"
            : `You press ${shortcut || "it"} again`,
        },
      ]}
      label="How a dictation runs"
    />
  );
}
