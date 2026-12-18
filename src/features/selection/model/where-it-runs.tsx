import { useSelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";
import { KeyCombo } from "@/features/settings/key-cap";
import { InfoList, InfoRow, RowTag } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  useChatShortcutName,
  usePolishShortcutName,
} from "@/features/shortcuts/use-shortcut-names";
import { getNormalizedOsPlatform, thisDevice } from "@/lib/os";

// Linux has no focus probe, so voice commands never run there.
const voiceCommandsAreAvailable = getNormalizedOsPlatform() !== "linux";

/** Every feature that runs on the language model, and where it starts. */
export function WhereItRuns() {
  const facts = useSelectionKeyFacts();
  // Names fall back to "the Polish key" before settings load, never an empty "with ."
  const polishKeys = usePolishShortcutName();
  const chatKeys = useChatShortcutName();
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        description={`Every feature below runs on ${thisDevice()} with the model in use.`}
        title="Where it runs"
      />
      <InfoList label="Features that use the model">
        <InfoRow
          description={`Rewrites the text you select with ${polishKeys}.`}
          title="Polish"
        >
          <KeyCombo keys={facts.polish.keys} size="sm" />
        </InfoRow>
        <InfoRow
          description={`Answers about the selection in the island with ${chatKeys}.`}
          title="Chat"
        >
          <KeyCombo keys={facts.chat.keys} size="sm" />
        </InfoRow>
        <InfoRow
          description="Writes the summary when a meeting ends."
          title="Meeting summaries"
        >
          <RowTag>Meetings</RowTag>
        </InfoRow>
        {voiceCommandsAreAvailable ? (
          <InfoRow
            description="Runs what you say when no text field has focus."
            title="Voice commands"
          >
            <RowTag>Selection › Prompts</RowTag>
          </InfoRow>
        ) : null}
      </InfoList>
    </div>
  );
}
