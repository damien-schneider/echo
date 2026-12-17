import { AppDataDirectory } from "@/components/settings/app-data-directory";
import { DebugLoggingToggle } from "@/components/settings/debug/debug-logging-toggle";
import { LogDirectory } from "@/components/settings/debug/log-directory";
import { LogLevelSelector } from "@/components/settings/debug/log-level-selector";
import { WordCorrectionThreshold } from "@/components/settings/debug/word-correction-threshold";
import { LegacyModelFiles } from "@/components/settings/models/legacy-model-files-section";
import { thisDevice } from "@/features/general/lib/platform-words";
import { SettingsSection } from "@/features/settings/settings-section";

export function AdvancedPage() {
  return (
    <>
      <SettingsSection title="Custom words">
        <WordCorrectionThreshold />
      </SettingsSection>
      <SettingsSection
        description={`For bug reports. Logs never leave ${thisDevice()} unless you send them.`}
        title="Logs"
      >
        <DebugLoggingToggle />
        <LogLevelSelector />
        <LogDirectory />
      </SettingsSection>
      <SettingsSection title="Data">
        <AppDataDirectory />
        <LegacyModelFiles />
      </SettingsSection>
    </>
  );
}
