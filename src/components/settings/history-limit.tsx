import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { IconAction } from "@/features/controls/icon-action";
import {
  historyTrimCopy,
  stepHistoryLimit,
} from "@/features/general/lib/history-steps";
import { SettingRow } from "@/features/settings/setting-row";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

interface Trim {
  count: number | null;
  limit: number;
}

const entryCount = z.number().int().nonnegative();

/** Unknown count still asks first: a smaller size deletes for good. */
const countBeyond = (limit: number) =>
  invoke("count_history_entries_beyond_limit", { limit })
    .then((count) => entryCount.parse(count))
    .catch(() => null);

/** "Keep fewer" deletes entries, so it asks for a second click with the count. */
function useKeepFewer(historyLimit: number) {
  const updateSetting = useSettingsStore((store) => store.updateSetting);
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  const [trim, setTrim] = useState<Trim | null>(null);
  const next = stepHistoryLimit(historyLimit, "fewer");
  const armed = isAwaitingConfirmation && trim?.limit === next ? trim : null;

  const apply = async ({ count, limit }: Trim) => {
    await updateSetting("history_limit", limit);
    const applied =
      useSettingsStore.getState().settings?.history_limit === limit;
    if (applied && count !== null && count > 0) {
      toast.success(historyTrimCopy(count).done);
    }
  };

  const keepFewer = async () => {
    if (armed) {
      await runOnSecondClick(() => apply(armed));
      return;
    }
    const count = await countBeyond(next);
    if (count === 0) {
      await apply({ count, limit: next });
      return;
    }
    setTrim({ count, limit: next });
    // already waiting for a stale step: the new count shows for the rest of that window
    if (!isAwaitingConfirmation) {
      await runOnSecondClick(() => Promise.resolve());
    }
  };

  return { armed, isRunning, keepFewer, next };
}

export function HistoryLimit() {
  const historyLimit = useSettingOrDefault("history_limit");
  const updating = useIsSettingUpdating("history_limit");
  const updateSetting = useSettingsStore((store) => store.updateSetting);
  const fewer = useKeepFewer(historyLimit);
  const more = stepHistoryLimit(historyLimit, "more");
  const confirm = fewer.armed ? historyTrimCopy(fewer.armed.count).confirm : "";
  return (
    <SettingRow
      description={
        confirm || "Echo keeps this many entries and deletes the oldest."
      }
      title="History size"
    >
      <div className="flex items-center gap-1.5">
        <IconAction
          busy={fewer.isRunning}
          disabled={updating || fewer.next === historyLimit}
          glyph={fewer.armed ? "check" : "minus"}
          label={confirm || "Keep fewer entries"}
          onClick={() => {
            fewer.keepFewer().catch(() => undefined);
          }}
          size="sm"
          tone={fewer.armed ? "danger" : "neutral"}
          tooltip={fewer.armed ? "Click again to delete" : "Keep fewer entries"}
          variant="surface"
        />
        <output
          aria-live="polite"
          className="w-11 text-center font-mono text-[13px] text-e-fg-1 tabular-nums"
        >
          {historyLimit}
        </output>
        <IconAction
          disabled={updating || more === historyLimit}
          glyph="plus"
          label="Keep more entries"
          onClick={() => {
            updateSetting("history_limit", more).catch(() => undefined);
          }}
          size="sm"
          variant="surface"
        />
      </div>
    </SettingRow>
  );
}
