import { FieldGroup } from "@ctrl-ui/react/ui/field";
import type { ReactNode } from "react";
import { DoubleShiftCaptureSetting } from "@/components/settings/captures/double-shift-capture-setting";
import { ShortcutActions } from "@/components/settings/echo-shortcut";
import { SurfacePromptPicker } from "@/components/settings/prompts/surface-prompt-picker";
import { ChoiceGroup, ChoiceItem } from "@/features/controls/choice-group";
import { useSelectionKeyStore } from "@/features/selection/keys/selection-key-store";
import {
  SELECTION_KEY_IDS,
  SELECTION_KEYS,
  type SelectionKeyId,
} from "@/features/selection/keys/selection-keys";
import { useSelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";
import { KeyCap, KeyCombo } from "@/features/settings/key-cap";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { useShortcutEditor } from "@/features/shortcuts/use-shortcut-editor";
import { useHasChanged } from "@/hooks/use-has-changed";
import { getNormalizedOsPlatform } from "@/lib/os";
import { cn } from "@/lib/utils";

type ShortcutEditor = ReturnType<typeof useShortcutEditor>;

const recordingKeys = (editor: ShortcutEditor) =>
  editor.recordedKeys.length === 0
    ? ["…"]
    : shortcutKeyLabels(
        editor.recordedKeys.join("+"),
        getNormalizedOsPlatform()
      );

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

/** Polish, Chat, Save as big keycaps; the picked one lights up. */
const KeySelector = ({ editor }: { editor?: ShortcutEditor }) => {
  const facts = useSelectionKeyFacts();
  const selected = useSelectionKeyStore((state) => state.selected);
  const select = useSelectionKeyStore((state) => state.select);
  const keysOf = (id: SelectionKeyId) =>
    editor?.isRecording && id === selected
      ? recordingKeys(editor)
      : facts[id].keys;
  const choose = (id: SelectionKeyId) => {
    // A recording belongs to one key; picking another ends it.
    if (editor?.isRecording) {
      editor.cancel();
    }
    select(id);
  };
  return (
    <ChoiceGroup<SelectionKeyId>
      className="grid min-w-0 grid-cols-3 gap-7 px-[46px]"
      label="Selection keys"
      onChange={choose}
      value={selected}
    >
      {SELECTION_KEY_IDS.map((id) => {
        const isSelected = id === selected;
        return (
          <ChoiceItem
            className={cn(
              "flex flex-col items-center gap-2 rounded-3xl py-2 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out)",
              !isSelected && "opacity-85 hover:opacity-100"
            )}
            key={id}
            label={SELECTION_KEYS[id].label}
            value={id}
          >
            <KeyCaps isSelected={isSelected} keys={keysOf(id)} />
            <span
              className={cn(
                "text-[12.5px] transition-[color,font-weight] duration-(--e-dur-2) ease-(--e-ease-out)",
                isSelected ? "font-semibold text-e-fg-1" : "text-e-fg-3"
              )}
            >
              {SELECTION_KEYS[id].label}
            </span>
          </ChoiceItem>
        );
      })}
    </ChoiceGroup>
  );
};

const SheetRow = ({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) => (
  <div className="flex h-[52px] items-center justify-between gap-3">
    <span className="text-[13.5px] text-e-fg-2">{label}</span>
    {children}
  </div>
);

const BoundKeyRows = ({
  editor,
  id,
}: {
  editor: ShortcutEditor;
  id: "chat" | "polish";
}) => {
  const { label, promptLabel } = SELECTION_KEYS[id];
  return (
    <>
      <SheetRow label={editor.isRecording ? "Press the new keys" : "Shortcut"}>
        <ShortcutActions
          bindingId={id}
          editor={editor}
          subject={`${label} shortcut`}
        />
      </SheetRow>
      <SheetRow label={promptLabel}>
        <SurfacePromptPicker label={promptLabel} surface={id} />
      </SheetRow>
    </>
  );
};

/** Key picker, then the shortcut and prompt of the picked key. */
export function KeySheet() {
  const selected = useSelectionKeyStore((state) => state.selected);
  // Save has no binding to record; its editor stays idle.
  const editor = useShortcutEditor(selected === "save" ? "polish" : selected);
  const fades = useHasChanged(selected);
  return (
    <div
      className="flex flex-col gap-[30px] px-6 pt-[30px] pb-7"
      ref={editor.containerRef}
    >
      <KeySelector editor={selected === "save" ? undefined : editor} />
      {/* Same height for every key, and the rows fade in when the key changes. */}
      <div
        className={cn("flex min-h-[104px] flex-col", fades && "e-fade-in")}
        key={selected}
      >
        {selected === "save" ? (
          // Its row lays out side by side only inside a field group.
          <FieldGroup>
            <DoubleShiftCaptureSetting />
          </FieldGroup>
        ) : (
          <BoundKeyRows editor={editor} id={selected} />
        )}
      </div>
    </div>
  );
}
