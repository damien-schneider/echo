import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import type { FeedFilter } from "@/features/history/feed/history-feed";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { KeyCombo } from "@/features/settings/key-cap";
import { StatusPanel } from "@/features/settings/status-panel";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
} from "@/features/shortcuts/shortcut-keys";
import {
  useDictateKeys,
  useDictateShortcutName,
} from "@/features/shortcuts/use-dictate-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSettingOrDefault } from "@/stores/settings-store";

function NoTranscriptions() {
  const openPage = useNavigationStore((state) => state.openPage);
  const keys = useDictateKeys();
  const shortcut = useDictateShortcutName();
  return (
    <StatusPanel
      actions={
        <Button
          onClick={() => openPage("history", "files")}
          size="md"
          variant="ghost"
        >
          <DotIcon name="waveform" />
          Transcribe a file
        </Button>
      }
      description={`Press ${shortcut} anywhere and say something. It lands here.`}
      title="No transcriptions yet"
      visual={<KeyCombo keys={keys} size="lg" state="lit" />}
    />
  );
}

function NoTypedText() {
  const tracking = useSettingOrDefault("input_tracking_enabled");
  const openPage = useNavigationStore((state) => state.openPage);
  return (
    <StatusPanel
      actions={
        tracking ? null : (
          <Button
            onClick={() => openPage("general", "privacy")}
            size="md"
            variant="ghost"
          >
            <DotIcon name="lock" />
            Open General › Privacy
          </Button>
        )
      }
      description={
        tracking
          ? "Type in any app and it lands here."
          : "Typed text is off. Turn it on in General › Privacy."
      }
      title="No typed text yet"
      visual={<DotIcon className="text-e-fg-2" name="keyboard" size={22} />}
    />
  );
}

function NoCaptures() {
  const enabled = useSettingOrDefault("double_shift_capture_enabled");
  const openPage = useNavigationStore((state) => state.openPage);
  return (
    <StatusPanel
      actions={
        enabled ? null : (
          <Button
            onClick={() => openPage("selection", "keys")}
            size="md"
            variant="ghost"
          >
            <DotIcon name="wand" />
            Open Selection › Keys
          </Button>
        )
      }
      description={
        enabled
          ? "Select text in any app, then tap Shift twice to keep it here."
          : "Saving with Shift twice is off. Turn it on in Selection › Keys."
      }
      title="Nothing captured yet"
      visual={
        <KeyCombo
          keys={shortcutKeyLabels(
            SAVE_SELECTION_BINDING,
            getNormalizedOsPlatform()
          )}
          size="lg"
          state="lit"
        />
      }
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
