import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@ctrl-ui/react/lib/cn";
import { KeyCap, KeyCombo } from "@echo/ui/key-cap";
import { useId } from "react";
import { DoubleShiftCaptureSetting } from "@/components/settings/captures/double-shift-capture-setting";
import { EchoShortcut } from "@/components/settings/echo-shortcut";
import { SurfacePromptPicker } from "@/components/settings/prompts/surface-prompt-picker";
import { useSelectionKeyFacts } from "@/features/selection/keys/facts/use-selection-key-facts";
import { useSelectionKeyStore } from "@/features/selection/keys/selection-key-store";
import {
  SELECTION_KEY_IDS,
  SELECTION_KEY_LABELS,
  type SelectionKeyId,
} from "@/features/selection/keys/selection-keys";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { useHasChanged } from "@/hooks/use-has-changed";

interface KeyCapsProps {
  isSelected: boolean;
  keys: readonly string[];
}

function KeyCaps({ isSelected, keys }: KeyCapsProps) {
  return keys.length === 0 ? (
    <KeyCap size="lg" state="ghost">
      —
    </KeyCap>
  ) : (
    <KeyCombo keys={keys} size="lg" state={isSelected ? "lit" : "ghost"} />
  );
}

function KeyCell({
  does,
  id,
  ...caps
}: KeyCapsProps & { does: string; id: SelectionKeyId }) {
  const textId = useId();
  return (
    <Radio.Root
      aria-describedby={`${textId}-does`}
      aria-labelledby={`${textId}-label`}
      className="hover-fill pressable flex flex-col items-center gap-3 rounded-(--radius-panel) px-3 pt-4 pb-3 [--hover-fill:var(--e-fill-1)] data-checked:bg-e-fill-2 data-checked:[--hover-fill:var(--e-fill-2)]"
      value={id}
    >
      <KeyCaps {...caps} />
      <span className="flex flex-col items-center gap-[3px] text-center">
        <span className="type-row-label text-e-fg-1" id={`${textId}-label`}>
          {SELECTION_KEY_LABELS[id]}
        </span>
        <span className="type-row-desc text-e-fg-2" id={`${textId}-does`}>
          {does}
        </span>
      </span>
    </Radio.Root>
  );
}

function KeySelector() {
  const facts = useSelectionKeyFacts();
  const selected = useSelectionKeyStore((state) => state.selected);
  const select = useSelectionKeyStore((state) => state.select);
  return (
    <RadioGroup<SelectionKeyId>
      aria-label="Selection keys"
      className="settings-panel grid min-w-0 grid-cols-3 gap-0.5"
      onValueChange={(id) => select(id)}
      value={selected}
    >
      {SELECTION_KEY_IDS.map((id) => (
        <KeyCell
          does={facts[id].does}
          id={id}
          isSelected={id === selected}
          key={id}
          keys={facts[id].keys}
        />
      ))}
    </RadioGroup>
  );
}

const BoundKeyRows = ({ id }: { id: "chat" | "polish" }) => (
  <>
    <EchoShortcut
      bindingId={id}
      subject={`${SELECTION_KEY_LABELS[id]} shortcut`}
      title="Shortcut"
    />
    <SettingRow title="Prompt">
      <SurfacePromptPicker surface={id} />
    </SettingRow>
  </>
);

export function KeySheet() {
  const selected = useSelectionKeyStore((state) => state.selected);
  const fades = useHasChanged(selected);
  return (
    <>
      <KeySelector />
      {/* Remount per key ends a recording; 169px is the two-row height, so Save never pulls the page up. */}
      <SettingsSection
        className={cn("min-h-[169px]", fades && "e-fade-in")}
        key={selected}
        title={SELECTION_KEY_LABELS[selected]}
      >
        {selected === "save" ? (
          <DoubleShiftCaptureSetting />
        ) : (
          <BoundKeyRows id={selected} />
        )}
      </SettingsSection>
    </>
  );
}
