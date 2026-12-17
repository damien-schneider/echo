import {
  shortcutKeyLabels,
  startedWithFact,
} from "@/features/dictate/record/shortcut-keys";
import { MonoLabel } from "@/features/settings/mono-label";
import { getNormalizedOsPlatform } from "@/lib/os";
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

const Fact = ({ name, value }: { name: string; value: string }) => (
  <div className="flex min-w-0 flex-col gap-1">
    <MonoLabel size="sm" tone="faint">
      {name}
    </MonoLabel>
    <p className="truncate font-medium text-[13px] text-e-fg-1">{value}</p>
  </div>
);

/** How a dictation starts and ends with the current settings. */
export function CaptureFacts() {
  const binding = useSetting("bindings")?.transcribe?.current_binding;
  const holdToTalk = useSetting("push_to_talk") === true;
  const microphone = useMicrophoneName();
  const keys = binding
    ? shortcutKeyLabels(binding, getNormalizedOsPlatform())
    : [];
  const shortcut = keys.join(" ");
  return (
    <div className="flex flex-wrap gap-x-10 gap-y-3 px-6">
      <Fact
        name="Started with"
        value={
          keys.length > 0
            ? startedWithFact(keys, holdToTalk)
            : "No shortcut set"
        }
      />
      <Fact name="Microphone" value={microphone} />
      <Fact
        name="Sent after"
        value={
          holdToTalk
            ? "You let go of the keys"
            : `You press ${shortcut || "it"} again`
        }
      />
    </div>
  );
}
