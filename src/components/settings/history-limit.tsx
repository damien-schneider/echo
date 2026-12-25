import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { stepHistoryLimit } from "@/features/general/lib/history-steps";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

export function HistoryLimit() {
  const historyLimit = useSetting("history_limit") ?? 5;
  const updating = useIsSettingUpdating("history_limit");
  const updateSetting = useSettingsStore((store) => store.updateSetting);
  const step = (direction: "more" | "fewer") => {
    const next = stepHistoryLimit(historyLimit, direction);
    if (next !== historyLimit) {
      updateSetting("history_limit", next);
    }
  };
  return (
    <SettingRow
      description="Echo keeps this many entries and deletes the oldest."
      title="History size"
    >
      <div className="flex items-center gap-1.5">
        <Button
          aria-label="Keep fewer entries"
          disabled={
            updating || stepHistoryLimit(historyLimit, "fewer") === historyLimit
          }
          iconOnly
          onClick={() => step("fewer")}
          size="md"
          variant="surface"
        >
          <DotIcon name="minus" size={13} />
        </Button>
        <output
          aria-live="polite"
          className="w-11 text-center font-mono text-[13px] text-e-fg-1 tabular-nums"
        >
          {historyLimit}
        </output>
        <Button
          aria-label="Keep more entries"
          disabled={
            updating || stepHistoryLimit(historyLimit, "more") === historyLimit
          }
          iconOnly
          onClick={() => step("more")}
          size="md"
          variant="surface"
        >
          <DotIcon name="plus" size={13} />
        </Button>
      </div>
    </SettingRow>
  );
}
