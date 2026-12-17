import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { z } from "zod";
import { DotIcon } from "@/components/ui/dot-icon";
import { shortcutKeyLabels } from "@/features/dictate/record/shortcut-keys";
import { useShortcutEditor } from "@/features/dictate/record/use-shortcut-editor";
import { KeyCap, KeyCombo } from "@/features/settings/key-cap";
import { SettingRow } from "@/features/settings/setting-row";
import { getNormalizedOsPlatform } from "@/lib/os";
import { listenCancellable } from "@/lib/tauri-listener";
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

const RecordingKeys = ({ keys }: { keys: string[] }) =>
  keys.length === 0 ? (
    <KeyCap size="lg" state="ghost">
      Press keys
    </KeyCap>
  ) : (
    <KeyCombo keys={keys} size="lg" state="lit" />
  );

interface EchoShortcutProps {
  bindingId: string;
  description?: string;
  title: string;
}

/** One global shortcut as keycaps, with Change to record new keys. */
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
  const platform = getNormalizedOsPlatform();
  if (!binding) {
    return (
      <SettingRow description={description} title={title}>
        <span className="type-row-desc text-e-fg-3">
          {isLoading ? "Loading…" : "No shortcut set"}
        </span>
      </SettingRow>
    );
  }
  const recorded = editor.recordedKeys.flatMap((key) =>
    shortcutKeyLabels(key, platform)
  );
  return (
    <SettingRow description={description} title={title}>
      <div className="flex items-center gap-1" ref={editor.containerRef}>
        {typesOnWaylandKeys ? <WaylandWarning /> : null}
        {editor.isRecording ? (
          <RecordingKeys keys={recorded} />
        ) : (
          <KeyCombo
            keys={shortcutKeyLabels(binding.current_binding, platform)}
            size="lg"
          />
        )}
        <Button
          className="ml-3"
          disabled={isUpdating}
          onClick={editor.isRecording ? editor.cancel : editor.start}
          size="md"
          variant="ghost"
        >
          {editor.isRecording ? "Cancel" : "Change"}
        </Button>
        {binding.current_binding === binding.default_binding ||
        editor.isRecording ? null : (
          <Button
            disabled={isUpdating}
            onClick={editor.reset}
            size="md"
            variant="ghost"
          >
            Reset
          </Button>
        )}
      </div>
    </SettingRow>
  );
}
