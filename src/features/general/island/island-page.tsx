import { ShowIslandSwitch } from "@/components/settings/show-overlay";
import { IslandPreview } from "@/features/general/island/island-preview";
import { SettingsSection } from "@/features/settings/settings-section";

export function IslandPage() {
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={<ShowIslandSwitch />}
        description="Drag it to any edge of the screen."
        title="Island"
      />
      <div className="px-6 py-1">
        <IslandPreview />
      </div>
    </div>
  );
}
