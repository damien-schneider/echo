import { useSelectionKeyStore } from "@/features/selection/keys/selection-key-store";
import {
  keyLegendCopy,
  keyLegendLabel,
  SELECTION_KEY_IDS,
} from "@/features/selection/keys/selection-keys";
import { useSelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";
import { cn } from "@/lib/utils";
import { useSettingOrDefault } from "@/stores/settings-store";

/** What each key does to the selected text; the key being set up stands out. */
export function KeyLegend() {
  const facts = useSelectionKeyFacts();
  const selected = useSelectionKeyStore((state) => state.selected);
  const saveEnabled = useSettingOrDefault("double_shift_capture_enabled");
  return (
    <ul aria-label="What each key does" className="flex flex-col gap-3.5">
      {SELECTION_KEY_IDS.map((id) => {
        const isSelected = id === selected;
        return (
          <li
            className={cn(
              "flex flex-col gap-1.5 px-6 transition-opacity",
              !isSelected && "opacity-50"
            )}
            key={id}
          >
            <span
              className={cn(
                "font-mono text-[10.5px] tracking-[1px]",
                isSelected ? "text-e-fg-1" : "text-e-fg-2"
              )}
            >
              {keyLegendLabel(id, facts[id].keys)}
            </span>
            <p
              className={cn(
                "text-e-fg-1 leading-normal",
                isSelected ? "type-body-lg" : "type-body"
              )}
            >
              {keyLegendCopy({
                id,
                promptName: facts[id].promptName,
                saveEnabled,
              })}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
