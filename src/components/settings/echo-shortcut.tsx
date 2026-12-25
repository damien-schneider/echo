import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useId, useState } from "react";
import { z } from "zod";
import { DotIcon } from "@/components/ui/dot-icon";
import { KeyCombo } from "@/features/settings/key-cap";
import { SettingRow } from "@/features/settings/setting-row";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { useShortcutEditor } from "@/features/shortcuts/use-shortcut-editor";
import { getNormalizedOsPlatform } from "@/lib/os";
import { listenCancellable } from "@/lib/tauri-listener";
import type { ShortcutBinding } from "@/lib/types";
import { useSetting, useSettingsStore } from "@/stores/settings-store";

const WaylandShortcutsSchema = z.array(
  z.object({ has_printable_key: z.boolean(), id: z.string() })
);

const typesOnWayland = (payload: unknown, bindingId: string) =>
  WaylandShortcutsSchema.safeParse(payload).data?.some(
    (shortcut) => shortcut.id === bindingId && shortcut.has_printable_key
  ) ?? false;

/** Wayland shortcuts don't swallow their keys: a printable key gets typed too. */
const useTypesOnWayland = (bindingId: string) => {
  const [types, setTypes] = useState(false);
  useEffect(() => {
    const update = (payload: unknown) =>
      setTypes(typesOnWayland(payload, bindingId));
    invoke<boolean>("is_wayland_session")
      .then((wayland) => (wayland ? invoke("get_wayland_shortcuts") : []))
      .then(update)
      .catch(() => setTypes(false));
    const stopReady = listenCancellable(() =>
      listen("wayland-shortcuts-ready", (event) => update(event.payload))
    );
    const stopChanged = listenCancellable(() =>
      listen("wayland-shortcuts-changed", (event) => update(event.payload))
    );
    return () => {
      stopReady();
      stopChanged();
    };
  }, [bindingId]);
  return types;
};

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

interface ShortcutButtonProps {
  binding: ShortcutBinding;
  disabled: boolean;
  editor: ReturnType<typeof useShortcutEditor>;
}

/** The keys are the button: press it, then press the new keys. */
const ShortcutButton = ({ binding, disabled, editor }: ShortcutButtonProps) => {
  const keysId = useId();
  const { isRecording } = editor;
  const platform = getNormalizedOsPlatform();
  const keys = isRecording
    ? editor.recordedKeys.flatMap((key) => shortcutKeyLabels(key, platform))
    : shortcutKeyLabels(binding.current_binding, platform);
  // One button for both states: the recorder treats clicks on detached nodes as outside.
  return (
    <Button
      aria-describedby={keysId}
      aria-label={
        isRecording
          ? `Cancel ${binding.name} shortcut change`
          : `Change ${binding.name} shortcut`
      }
      className="[--cui-button-gap:10px]"
      disabled={disabled}
      onClick={isRecording ? editor.cancel : editor.start}
      size="md"
      variant="surface"
    >
      <span id={keysId}>
        {keys.length === 0 ? (
          "Press keys"
        ) : (
          <KeyCombo keys={keys} state={isRecording ? "lit" : "ghost"} />
        )}
      </span>
      <DotIcon
        className="text-e-fg-2"
        name={isRecording ? "close" : "pencil"}
        size={14}
      />
    </Button>
  );
};

interface EchoShortcutProps {
  bindingId: string;
  description?: string;
  title: string;
}

/** One global shortcut, changed by pressing its own keys. */
export function EchoShortcut({
  bindingId,
  title,
  description,
}: EchoShortcutProps) {
  const binding = useSetting("bindings")?.[bindingId];
  const isLoading = useSettingsStore((state) => state.isLoading);
  const isUpdating = useSettingsStore((state) =>
    Boolean(state.isUpdating[`binding_${bindingId}`])
  );
  const editor = useShortcutEditor(bindingId);
  const typesOnWaylandKeys = useTypesOnWayland(bindingId);
  if (!binding) {
    return (
      <SettingRow description={description} title={title}>
        <span className="type-row-desc text-e-fg-3">
          {isLoading ? "Loading…" : "No shortcut set"}
        </span>
      </SettingRow>
    );
  }
  const isCustom = binding.current_binding !== binding.default_binding;
  return (
    <SettingRow description={description} title={title}>
      <div className="flex items-center gap-2" ref={editor.containerRef}>
        {typesOnWaylandKeys ? <WaylandWarning /> : null}
        {isCustom && !editor.isRecording ? (
          <Button
            aria-label={`Reset ${binding.name} shortcut`}
            disabled={isUpdating}
            iconOnly
            onClick={editor.reset}
            size="md"
            title="Back to the default keys"
            variant="ghost"
          >
            <DotIcon name="redo" />
          </Button>
        ) : null}
        <ShortcutButton
          binding={binding}
          disabled={isUpdating}
          editor={editor}
        />
      </div>
    </SettingRow>
  );
}
