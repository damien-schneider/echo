import { KeyCombo } from "@echo/ui/key-cap";
import { useSelectionKeyFacts } from "@/features/selection/keys/facts/use-selection-key-facts";
import { InfoList, InfoRow, RowTag } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import { thisDevice } from "@/lib/os";

export function WhereItRuns() {
  const facts = useSelectionKeyFacts();
  const { canReadSelections, canRunVoiceCommands } = useSystemAbilities();
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        description={`Every feature below runs on ${thisDevice()} with the model in use.`}
        title="Where it runs"
      />
      <InfoList label="Features that use the model">
        <InfoRow
          description={`Rewrites the text you ${canReadSelections ? "select" : "copy"}.`}
          title="Polish"
        >
          <KeyCombo keys={facts.polish.keys} size="sm" />
        </InfoRow>
        <InfoRow
          description={`Answers about the text you ${canReadSelections ? "select" : "copy"}, in the island.`}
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
        {canRunVoiceCommands ? (
          <InfoRow
            description="Runs what you say when no text field has focus."
            title="Voice commands"
          >
            <RowTag>Selection › Tools</RowTag>
          </InfoRow>
        ) : null}
      </InfoList>
    </div>
  );
}
