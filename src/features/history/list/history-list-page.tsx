import { TooltipProvider } from "@ctrl-ui/react/ui/tooltip";
import {
  combineSources,
  type FeedEntry,
  type FeedFilter,
  feedFor,
  sourcesFor,
} from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import {
  dateOfSeconds,
  weekActivity,
} from "@/features/history/feed/history-time";
import { useFixWordSelection } from "@/features/history/list/fix-word-store";
import { HistoryEntryRow } from "@/features/history/list/history-entry-row";
import { dayGroupId, WeekStrip } from "@/features/history/list/week-strip";
import { HistoryEmptyState } from "@/features/history/states/history-empty-state";
import { HistoryErrorState } from "@/features/history/states/history-error-state";
import { groupByDay } from "@/lib/utils/time-format";

const dateOfEntry = (entry: FeedEntry) => dateOfSeconds(entry.timestamp);

function HistoryFeed({ entries }: { entries: FeedEntry[] }) {
  const now = new Date();
  useFixWordSelection();
  return (
    <TooltipProvider>
      <WeekStrip days={weekActivity(entries.map(dateOfEntry), now)} />
      {groupByDay(entries, dateOfEntry, now).map((group) => (
        <section
          aria-labelledby={`${dayGroupId(group.key)}-title`}
          className="flex scroll-mt-4 flex-col gap-3"
          id={dayGroupId(group.key)}
          key={group.key}
        >
          <h2
            className="px-6 font-semibold text-[13.5px] text-e-fg-1"
            id={`${dayGroupId(group.key)}-title`}
          >
            {group.label}
          </h2>
          <ul className="flex flex-col">
            {group.items.map((item) => (
              <HistoryEntryRow item={item} key={item.key} />
            ))}
          </ul>
        </section>
      ))}
    </TooltipProvider>
  );
}

/** All, Dictations, Typed or Captures: the entries of that kind, grouped by day. */
export function HistoryListPage({ filter }: { filter: FeedFilter }) {
  const dictations = useHistorySourcesStore((state) => state.dictations);
  const typed = useHistorySourcesStore((state) => state.typed);
  const captures = useHistorySourcesStore((state) => state.captures);
  const retryAll = useHistorySourcesStore((state) => state.retryAll);
  const view = combineSources(
    { captures, dictations, typed },
    sourcesFor(filter)
  );
  if (view.status === "failed") {
    return <HistoryErrorState detail={view.message} onRetry={retryAll} />;
  }
  if (view.status === "loading") {
    return (
      <p
        aria-busy="true"
        className="px-6 py-16 text-center text-[13px] text-e-fg-3"
      >
        Loading your history…
      </p>
    );
  }
  const entries = feedFor(filter, view.sources);
  if (entries.length === 0) {
    return <HistoryEmptyState filter={filter} />;
  }
  return <HistoryFeed entries={entries} />;
}
