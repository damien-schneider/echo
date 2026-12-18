import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { DotIcon } from "@echo/ui/dot-icon";
import { KeyCap, KeyCombo } from "@echo/ui/key-cap";
import { SettingRow } from "@/features/settings/setting-row";
import { useTypesOnWayland } from "@/features/shortcuts/recording/shortcut-wayland";
import { useShortcutEditor } from "@/features/shortcuts/recording/use-shortcut-editor";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { useHasChanged } from "@/hooks/use-has-changed";
import { getNormalizedOsPlatform } from "@/lib/os";
import {
  useIsBindingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

type ShortcutEditor = ReturnType<typeof useShortcutEditor>;

const WaylandWarning = () => (
  <Tooltip>
    <TooltipTrigger render={<span className="inline-flex" />}>
      <DotIcon
        className="text-e-rec-text"
        label="May type a character"
        name="warning"
        size={14}
      />
    </TooltipTrigger>
    <TooltipContent className="max-w-xs" side="bottom">
      On Wayland this shortcut may also type its character. Pick one without a
      letter or digit.
    </TooltipContent>
  </Tooltip>
);

interface ShortcutActionsProps {
  bindingId: string;
  editor: ShortcutEditor;
  /** What the buttons change, for screen readers: "Polish shortcut". */
  subject: string;
}

export function ShortcutActions({
  bindingId,
  editor,
  subject,
}: ShortcutActionsProps) {
  const binding = useSetting("bindings")?.[bindingId];
  const isUpdating = useIsBindingUpdating(bindingId);
  const typesOnWaylandKeys = useTypesOnWayland(bindingId);
  const canReset =
    binding !== undefined &&
    binding.current_binding !== binding.default_binding;
  const resetFades = useHasChanged(canReset);
  // One button toggles Change ↔ Cancel: the recorder treats clicks on detached nodes as outside.
  return (
    <div className="flex items-center gap-1">
      {typesOnWaylandKeys ? <WaylandWarning /> : null}
      <Button
        aria-label={
          editor.isRecording ? `Cancel ${subject} change` : `Change ${subject}`
        }
        disabled={!binding || isUpdating}
        onClick={editor.isRecording ? editor.cancel : editor.start}
        size="md"
        variant="ghost"
      >
        {editor.isRecording ? "Cancel" : "Change"}
      </Button>
      {canReset ? (
        // Stays put (disabled) while recording, so Change never shifts under the pointer.
        <span className={cn(resetFades && "e-fade-in")}>
          <Button
            aria-label={`Reset ${subject}`}
            disabled={isUpdating || editor.isRecording}
            onClick={editor.reset}
            size="md"
            variant="ghost"
          >
            Reset
          </Button>
        </span>
      ) : null}
    </div>
  );
}

const RecordingKeys = ({ keys }: { keys: string[] }) =>
  keys.length === 0 ? (
    <KeyCap size="lg" state="ghost">
      Press the new keys
    </KeyCap>
  ) : (
    <KeyCombo keys={keys} size="lg" state="lit" />
  );

interface EchoShortcutProps {
  bindingId: string;
  description?: string;
  subject: string;
  title: string;
}

export function EchoShortcut({
  bindingId,
  description,
  subject,
  title,
}: EchoShortcutProps) {
  const binding = useSetting("bindings")?.[bindingId];
  const isLoading = useSettingsStore((state) => state.isLoading);
  const editor = useShortcutEditor(bindingId);
  const platform = getNormalizedOsPlatform();
  const keysFade = useHasChanged(editor.isRecording);
  if (!binding) {
    return (
      <SettingRow description={description} title={title}>
        <span className="type-row-desc text-e-fg-3">
          {isLoading ? "Loading…" : "No shortcut set"}
        </span>
      </SettingRow>
    );
  }
  return (
    <SettingRow description={description} title={title}>
      {/* -mr-3.5: the trailing ghost button's label ends where filled controls do. */}
      <div
        className="-mr-3.5 flex items-center gap-4"
        ref={editor.containerRef}
      >
        <span
          className={cn(keysFade && "e-fade-in")}
          key={editor.isRecording ? "recording" : "current"}
        >
          {editor.isRecording ? (
            <RecordingKeys
              keys={shortcutKeyLabels(editor.recordedKeys.join("+"), platform)}
            />
          ) : (
            <KeyCombo
              keys={shortcutKeyLabels(binding.current_binding, platform)}
              size="lg"
            />
          )}
        </span>
        <ShortcutActions
          bindingId={bindingId}
          editor={editor}
          subject={subject}
        />
      </div>
    </SettingRow>
  );
}
