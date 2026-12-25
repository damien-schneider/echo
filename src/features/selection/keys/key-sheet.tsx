import { DoubleShiftCaptureSetting } from "@/components/settings/captures/double-shift-capture-setting";
import { EchoShortcut } from "@/components/settings/echo-shortcut";
import { SurfacePromptPicker } from "@/components/settings/prompts/surface-prompt-picker";
import {
  SELECTION_KEY_IDS,
  SELECTION_KEYS,
  type SelectionKeyId,
} from "@/features/selection/keys/selection-keys";
import type { SelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";
import { KeyCap, KeyCombo } from "@/features/settings/key-cap";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";

interface KeySheetProps {
  facts: Record<SelectionKeyId, SelectionKeyFacts>;
  onSelect: (id: SelectionKeyId) => void;
  selected: SelectionKeyId;
}

const KeyCaps = ({
  isSelected,
  keys,
}: {
  isSelected: boolean;
  keys: readonly string[];
}) =>
  keys.length === 0 ? (
    <KeyCap size="lg" state="ghost">
      —
    </KeyCap>
  ) : (
    <KeyCombo keys={keys} size="lg" state={isSelected ? "lit" : "ghost"} />
  );

const KeySelector = ({ facts, onSelect, selected }: KeySheetProps) => (
  <fieldset
    aria-label="Selection keys"
    className="settings-panel grid min-w-0 grid-cols-3 gap-0.5"
  >
    {SELECTION_KEY_IDS.map((id) => (
      <label
        className="hover-fill pressable flex flex-col items-center gap-3 rounded-(--radius-panel) px-3 pt-4 pb-3 [--hover-fill:var(--e-fill-1)] has-checked:bg-e-fill-2 has-checked:[--hover-fill:var(--e-fill-2)]"
        key={id}
      >
        <input
          aria-describedby={`${id}-key-does`}
          aria-label={SELECTION_KEYS[id].label}
          checked={id === selected}
          className="sr-only"
          name="selection-key"
          onChange={() => onSelect(id)}
          type="radio"
          value={id}
        />
        <KeyCaps isSelected={id === selected} keys={facts[id].keys} />
        <span className="flex flex-col items-center gap-[3px] text-center">
          <span className="type-row-label text-e-fg-1">
            {SELECTION_KEYS[id].label}
          </span>
          <span className="type-row-desc text-e-fg-2" id={`${id}-key-does`}>
            {SELECTION_KEYS[id].does}
          </span>
        </span>
      </label>
    ))}
  </fieldset>
);

const BoundKeyRows = ({ id }: { id: "chat" | "polish" }) => (
  <>
    <EchoShortcut bindingId={id} title="Shortcut" />
    <SettingRow title="Prompt">
      <SurfacePromptPicker surface={id} />
    </SettingRow>
  </>
);

/** Key picker, then the settings of the picked key. */
export function KeySheet(props: KeySheetProps) {
  const { selected } = props;
  return (
    <>
      <KeySelector {...props} />
      {/* Remount per key so a recording never carries over to another shortcut. */}
      <SettingsSection key={selected} title={SELECTION_KEYS[selected].label}>
        {selected === "save" ? (
          <DoubleShiftCaptureSetting />
        ) : (
          <BoundKeyRows id={selected} />
        )}
      </SettingsSection>
    </>
  );
}
