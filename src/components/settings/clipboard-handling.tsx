import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { SettingRow } from "@/features/settings/setting-row";
import type { ClipboardHandling } from "@/lib/types";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const CLIPBOARD_CHOICES = [
  { label: "What I copied", value: "dont_modify" },
  { label: "The dictation", value: "copy_to_clipboard" },
] as const satisfies readonly { label: string; value: ClipboardHandling }[];

const isClipboardHandling = (value: unknown) =>
  CLIPBOARD_CHOICES.find((choice) => choice.value === value)?.value;

/** What stays on the clipboard once the text is pasted. */
export const ClipboardHandlingSetting = () => {
  const selected = useSetting("clipboard_handling") ?? "dont_modify";
  const updating = useIsSettingUpdating("clipboard_handling");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="What stays on the clipboard once the text is in."
      title="Keep"
    >
      <Tabs
        onValueChange={(value) => {
          const handling = isClipboardHandling(value);
          if (handling && !updating) {
            updateSetting("clipboard_handling", handling);
          }
        }}
        value={selected}
      >
        <TabsList aria-label="Clipboard after pasting" size="sm">
          {CLIPBOARD_CHOICES.map(({ label, value }) => (
            <TabsTab key={value} value={value}>
              {label}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </SettingRow>
  );
};
