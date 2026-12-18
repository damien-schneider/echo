import { cn } from "@ctrl-ui/react/lib/cn";
import { startedWithFact } from "@/features/dictate/record/record-facts";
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

const Wording = ({ shown, text }: { shown: boolean; text: string }) => (
  <span
    aria-hidden={shown ? undefined : true}
    className={cn(
      "col-start-1 row-start-1 min-w-0 truncate transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
      !shown && "opacity-0"
    )}
  >
    {text}
  </span>
);

interface HoldValueProps {
  held: boolean;
  whenHeld: string;
  whenPressed: string;
}

// Both wordings share one cell, so the column keeps the wider width and Hold to talk cross-fades them.
const HoldValue = ({ held, whenHeld, whenPressed }: HoldValueProps) => (
  <span className="grid min-w-0">
    <Wording shown={!held} text={whenPressed} />
    <Wording shown={held} text={whenHeld} />
  </span>
);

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
            keys.length > 0 ? (
              <HoldValue
                held={holdToTalk}
                whenHeld={startedWithFact(keys, true)}
                whenPressed={startedWithFact(keys, false)}
              />
            ) : (
              "No shortcut set"
            ),
        },
        { name: "Microphone", value: microphone },
        {
          name: "Sent after",
          value: (
            <HoldValue
              held={holdToTalk}
              whenHeld="You let go of the keys"
              whenPressed={`You press ${shortcut || "it"} again`}
            />
          ),
        },
      ]}
      label="How a dictation runs"
    />
  );
}
