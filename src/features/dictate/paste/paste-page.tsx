import { ClipboardHandlingSetting } from "@/components/settings/clipboard-handling";
import { PasteMethodSetting } from "@/components/settings/paste-method";
import { PastePreview } from "@/features/dictate/paste/paste-preview";
import { StagePanel } from "@/features/dictate/stage-panel";
import { SettingsSection } from "@/features/settings/settings-section";
import { useSetting } from "@/stores/settings-store";

export function PastePage() {
  const copyOnly = useSetting("paste_method") === "clipboard_only";
  return (
    <>
      <StagePanel spacing="tight">
        <PastePreview />
      </StagePanel>
      <PasteMethodSetting />
      {copyOnly ? null : (
        <SettingsSection title="Clipboard after pasting">
          <ClipboardHandlingSetting />
        </SettingsSection>
      )}
    </>
  );
}
