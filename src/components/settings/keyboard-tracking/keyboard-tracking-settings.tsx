import { InputTrackingExcludedApps } from "@/components/settings/input-tracking-excluded-apps";
import { InputTrackingIdleTimeout } from "@/components/settings/input-tracking-idle-timeout";
import { TypedTextSwitch } from "@/components/settings/input-tracking-toggle";
import { AccessibilityStatus } from "@/components/settings/keyboard-tracking/accessibility-status";
import { SettingsSection } from "@/features/settings/settings-section";
import { useSettingOrDefault } from "@/stores/settings-store";

export const KeyboardTrackingSettings = () => {
  const inputTrackingEnabled = useSettingOrDefault("input_tracking_enabled");
  return (
    <SettingsSection
      action={<TypedTextSwitch />}
      description="Echo keeps what you type next to what you say, so History has both."
      title="Typed text"
    >
      {inputTrackingEnabled ? (
        <>
          <AccessibilityStatus />
          <InputTrackingExcludedApps />
          <InputTrackingIdleTimeout />
        </>
      ) : null}
    </SettingsSection>
  );
};
