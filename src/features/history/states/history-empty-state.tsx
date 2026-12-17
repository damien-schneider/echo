import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import type { FeedFilter } from "@/features/history/feed/history-feed";
import { shortcutKeys } from "@/features/history/states/shortcut-keys";
import { StatusPanel } from "@/features/history/states/status-panel";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { KeyCombo } from "@/features/settings/key-cap";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSetting } from "@/stores/settings-store";

const DEFAULT_BINDING = "option+space";

function NoTranscriptions() {
  const bindings = useSetting("bindings");
  const openPage = useNavigationStore((state) => state.openPage);
  const keys = shortcutKeys(
    bindings?.transcribe?.current_binding ?? DEFAULT_BINDING,
    getNormalizedOsPlatform() === "mac"
  );
  return (
    <StatusPanel
      actions={
        <Button onClick={() => openPage("history", "files")} variant="ghost">
          <DotIcon name="waveform" />
          Transcribe a file
        </Button>
      }
      description={`Press ${keys.join(" ")} anywhere and say something. It lands here.`}
      title="No transcriptions yet"
      visual={<KeyCombo keys={keys} size="lg" state="lit" />}
    />
  );
}

function NoTypedText() {
  const tracking = useSetting("input_tracking_enabled") ?? false;
  const openPage = useNavigationStore((state) => state.openPage);
  return (
    <StatusPanel
      actions={
        tracking ? null : (
          <Button
            onClick={() => openPage("general", "privacy")}
            variant="ghost"
          >
            <DotIcon name="lock" />
            Open Privacy
          </Button>
        )
      }
      description={
        tracking
          ? "Type in any app and it lands here."
          : "Typed-text tracking is off. Turn it on in General › Privacy."
      }
      title="No typed text yet"
      visual={<DotIcon className="text-e-fg-2" name="keyboard" size={22} />}
    />
  );
}

function NoCaptures() {
  const enabled = useSetting("double_shift_capture_enabled") ?? true;
  const openPage = useNavigationStore((state) => state.openPage);
  return (
    <StatusPanel
      actions={
        enabled ? null : (
          <Button onClick={() => openPage("selection", "keys")} variant="ghost">
            <DotIcon name="wand" />
            Open Selection keys
          </Button>
        )
      }
      description={
        enabled
          ? "Select text in any app, then tap Shift twice to keep it here."
          : "Saving with Shift twice is off. Turn it on in Selection › Keys."
      }
      title="Nothing captured yet"
      visual={<KeyCombo keys={["⇧", "⇧"]} size="lg" state="lit" />}
    />
  );
}

/** What an empty filter says, and how to fill it. */
export function HistoryEmptyState({ filter }: { filter: FeedFilter }) {
  if (filter === "typed") {
    return <NoTypedText />;
  }
  if (filter === "captures") {
    return <NoCaptures />;
  }
  return <NoTranscriptions />;
}
