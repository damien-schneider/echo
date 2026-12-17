import { AutostartToggle } from "@/components/settings/autostart-toggle";
import { OpenWindowAtLaunch } from "@/components/settings/start-hidden";
import { AppearanceSetting } from "@/features/general/appearance-setting";
import { SettingsSection } from "@/features/settings/settings-section";

export function StartupPage() {
  return (
    <>
      <SettingsSection title="Startup">
        <AutostartToggle />
        <OpenWindowAtLaunch />
      </SettingsSection>
      <SettingsSection title="Appearance">
        <AppearanceSetting />
      </SettingsSection>
    </>
  );
}
