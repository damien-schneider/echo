import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { KeyCombo } from "@echo/ui/key-cap";
import type { ComponentProps, ReactNode } from "react";
import type { FeedFilter } from "@/features/history/feed/history-feed";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { StatusPanel } from "@/features/settings/status-panel";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
} from "@/features/shortcuts/shortcut-keys";
import {
  useDictateKeys,
  useDictateShortcutName,
} from "@/features/shortcuts/use-dictate-keys";
import { useShortcutWorks } from "@/features/shortcuts/use-shortcut-names";
import {
  MISSING_ABILITY,
  useSystemAbilities,
} from "@/hooks/use-system-abilities";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSettingOrDefault } from "@/stores/settings-store";

const PanelIcon = ({ name }: Pick<ComponentProps<typeof DotIcon>, "name">) => (
  <DotIcon className="text-e-fg-2" name={name} size={22} />
);

interface OpenPageButtonProps {
  children: ReactNode;
  glyph: ComponentProps<typeof DotIcon>["name"];
  onClick: () => void;
}

const OpenPageButton = ({ children, glyph, onClick }: OpenPageButtonProps) => (
  <Button onClick={onClick} size="md" variant="ghost">
    <DotIcon name={glyph} />
    {children}
  </Button>
);

function NoTranscriptions() {
  const openPage = useNavigationStore((state) => state.openPage);
  const keys = useDictateKeys();
  const shortcut = useDictateShortcutName();
  const shortcutWorks = useShortcutWorks("transcribe");
  return (
    <StatusPanel
      actions={
        <OpenPageButton
          glyph="waveform"
          onClick={() => openPage("history", "files")}
        >
          Transcribe a file
        </OpenPageButton>
      }
      description={
        shortcutWorks
          ? `Press ${shortcut} anywhere and say something. It lands here.`
          : "What you dictate lands here."
      }
      title="No transcriptions yet"
      visual={
        keys.length > 0 ? (
          <KeyCombo keys={keys} size="lg" state="lit" />
        ) : (
          <PanelIcon name="microphone" />
        )
      }
    />
  );
}

function NoTypedText() {
  const { canRecordTypedText } = useSystemAbilities();
  const tracking = useSettingOrDefault("input_tracking_enabled");
  const openPage = useNavigationStore((state) => state.openPage);
  if (!canRecordTypedText) {
    return (
      <StatusPanel
        description={MISSING_ABILITY.canRecordTypedText}
        title="Typed text isn’t kept here"
        visual={<PanelIcon name="keyboard" />}
      />
    );
  }
  return (
    <StatusPanel
      actions={
        tracking ? null : (
          <OpenPageButton
            glyph="lock"
            onClick={() => openPage("general", "privacy")}
          >
            Open General › Privacy
          </OpenPageButton>
        )
      }
      description={
        tracking
          ? "Type in any app and it lands here."
          : "Typed text is off. Turn it on in General › Privacy."
      }
      title="No typed text yet"
      visual={<PanelIcon name="keyboard" />}
    />
  );
}

function NoCaptures() {
  const { canSaveWithDoubleShift } = useSystemAbilities();
  const enabled = useSettingOrDefault("double_shift_capture_enabled");
  const openPage = useNavigationStore((state) => state.openPage);
  if (!canSaveWithDoubleShift) {
    return (
      <StatusPanel
        description={MISSING_ABILITY.canSaveWithDoubleShift}
        title="Shift twice can’t save here"
        visual={<PanelIcon name="wand" />}
      />
    );
  }
  return enabled ? (
    <StatusPanel
      description="Select text in any app, then tap Shift twice to keep it here."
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
  ) : (
    <StatusPanel
      actions={
        <OpenPageButton
          glyph="wand"
          onClick={() => openPage("selection", "keys")}
        >
          Open Selection › Keys
        </OpenPageButton>
      }
      description="Saving with Shift twice is off. Turn it on in Selection › Keys."
      title="Nothing captured yet"
      visual={<PanelIcon name="wand" />}
    />
  );
}

export function HistoryEmptyState({ filter }: { filter: FeedFilter }) {
  if (filter === "typed") {
    return <NoTypedText />;
  }
  if (filter === "captures") {
    return <NoCaptures />;
  }
  return <NoTranscriptions />;
}
