import { Button } from "@ctrl-ui/react/ui/button";
import { FieldGroup } from "@ctrl-ui/react/ui/field";
import type { ReactNode } from "react";
import { DoubleShiftCaptureSetting } from "@/components/settings/captures/double-shift-capture-setting";
import { SurfacePromptPicker } from "@/components/settings/prompts/surface-prompt-picker";
import { DotIcon } from "@/components/ui/dot-icon";
import { useShortcutEditor } from "@/features/dictate/record/use-shortcut-editor";
import {
  bindingKeyLabels,
  SELECTION_KEY_IDS,
  SELECTION_KEYS,
  type SelectionKeyId,
  withKeyIds,
} from "@/features/selection/keys/selection-keys";
import type { SelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";
import { KeyCap } from "@/features/settings/key-cap";
import { getNormalizedOsPlatform } from "@/lib/os";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/stores/settings-store";

type ShortcutEditor = ReturnType<typeof useShortcutEditor>;

interface KeySheetProps {
  facts: Record<SelectionKeyId, SelectionKeyFacts>;
  onSelect: (id: SelectionKeyId) => void;
  selected: SelectionKeyId;
}

interface KeySelectorProps extends KeySheetProps {
  /** Shortcut editor of the selected key; Save has none. */
  editor?: ShortcutEditor;
}

const shownKeys = (
  id: SelectionKeyId,
  { editor, facts, selected }: KeySelectorProps
) => {
  if (!(editor?.isRecording && id === selected)) {
    return facts[id].keys;
  }
  return editor.recordedKeys.length === 0
    ? ["…"]
    : bindingKeyLabels(
        editor.recordedKeys.join("+"),
        getNormalizedOsPlatform()
      );
};

const KeyCaps = ({
  isSelected,
  keys,
}: {
  isSelected: boolean;
  keys: readonly string[];
}) => (
  <span className="flex gap-1.5">
    {keys.length === 0 ? (
      <KeyCap size="lg" state="ghost">
        —
      </KeyCap>
    ) : (
      withKeyIds(keys).map(({ id, label }) => (
        <KeyCap key={id} size="lg" state={isSelected ? "lit" : "ghost"}>
          {label}
        </KeyCap>
      ))
    )}
  </span>
);

const KeySelector = (props: KeySelectorProps) => (
  <fieldset
    aria-label="Selection keys"
    className="grid min-w-0 grid-cols-3 gap-7 px-[46px]"
  >
    {SELECTION_KEY_IDS.map((id) => {
      const isSelected = id === props.selected;
      return (
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-3xl py-2 transition-opacity has-focus-visible:ring-2 has-focus-visible:ring-e-edge-strong",
            !isSelected && "opacity-85 hover:opacity-100"
          )}
          key={id}
        >
          <input
            aria-label={SELECTION_KEYS[id].label}
            checked={isSelected}
            className="sr-only"
            name="selection-key"
            onChange={() => props.onSelect(id)}
            type="radio"
            value={id}
          />
          <KeyCaps isSelected={isSelected} keys={shownKeys(id, props)} />
          <span
            className={cn(
              "text-[12.5px]",
              isSelected ? "font-semibold text-e-fg-1" : "text-e-fg-3"
            )}
          >
            {SELECTION_KEYS[id].label}
          </span>
        </label>
      );
    })}
  </fieldset>
);

const SheetRow = ({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) => (
  <div className="flex h-[52px] items-center justify-between gap-3">
    <span className="text-[13.5px] text-e-fg-2">{label}</span>
    <div className="flex items-center gap-1">{children}</div>
  </div>
);

const ShortcutRow = ({
  editor,
  facts,
  id,
}: {
  editor: ShortcutEditor;
  facts: SelectionKeyFacts;
  id: "chat" | "polish";
}) => {
  const isUpdating = useSettingsStore((s) =>
    Boolean(s.isUpdating[`binding_${id}`])
  );
  const label = SELECTION_KEYS[id].label;
  const { binding } = facts;
  // One button toggles Change ↔ Cancel: the recorder treats clicks on detached nodes as outside.
  return (
    <SheetRow label={editor.isRecording ? "Press the new keys" : "Shortcut"}>
      {!editor.isRecording &&
      binding &&
      binding.current_binding !== binding.default_binding ? (
        <Button
          aria-label={`Reset ${label} shortcut`}
          iconOnly
          onClick={editor.reset}
          size="sm"
          variant="ghost"
        >
          <DotIcon name="redo" />
        </Button>
      ) : null}
      <Button
        aria-label={
          editor.isRecording
            ? `Cancel ${label} shortcut change`
            : `Change ${label} shortcut`
        }
        disabled={!binding || isUpdating}
        onClick={editor.isRecording ? editor.cancel : editor.start}
        size="sm"
        variant="ghost"
      >
        {editor.isRecording ? null : <DotIcon name="keyboard" />}
        {editor.isRecording ? "Cancel" : "Change"}
      </Button>
    </SheetRow>
  );
};

const BoundKeySheet = (props: KeySheetProps & { id: "chat" | "polish" }) => {
  const { facts, id } = props;
  const editor = useShortcutEditor(id);
  const { promptLabel } = SELECTION_KEYS[id];
  return (
    <div
      className="flex flex-col gap-[30px] px-6 pt-[30px] pb-7"
      ref={editor.containerRef}
    >
      <KeySelector {...props} editor={editor} />
      <div className="flex flex-col">
        <ShortcutRow editor={editor} facts={facts[id]} id={id} />
        <SheetRow label={promptLabel}>
          <SurfacePromptPicker label={promptLabel} surface={id} />
        </SheetRow>
      </div>
    </div>
  );
};

/** Key picker, then the shortcut and prompt of the picked key. */
export function KeySheet(props: KeySheetProps) {
  const { selected } = props;
  if (selected === "save") {
    return (
      <div className="flex flex-col gap-[30px] pt-[30px] pb-7">
        <div className="px-6">
          <KeySelector {...props} />
        </div>
        {/* Its row lays out side by side only inside a field group. */}
        <div className="px-6">
          <FieldGroup>
            <DoubleShiftCaptureSetting />
          </FieldGroup>
        </div>
      </div>
    );
  }
  // Remount per key so a recording never carries over to another shortcut.
  return <BoundKeySheet {...props} id={selected} key={selected} />;
}
