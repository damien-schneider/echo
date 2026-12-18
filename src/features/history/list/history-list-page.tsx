import { useState } from "react";
import { flushSync } from "react-dom";
import { usePresence } from "@/features/controls/presence";
import { DaySection } from "@/features/entry-list/day-section";
import { LoadingEntries } from "@/features/entry-list/loading-entries";
import {
  combineSources,
  type FeedEntry,
  type FeedFilter,
  feedFor,
  type SourceFailure,
  sourcesFor,
} from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import { weekActivity } from "@/features/history/feed/history-time";
import { useFixWordSelection } from "@/features/history/fix-word/fix-word-store";
import { HistoryEntryRow } from "@/features/history/list/history-entry-row";
import { OlderEntries } from "@/features/history/list/older-entries";
import { dayGroupId, WeekStrip } from "@/features/history/list/week-strip";
import { HistoryEmptyState } from "@/features/history/states/history-empty-state";
import { HistoryErrorState } from "@/features/history/states/history-error-state";
import {
  PartialLoadNotice,
  SOURCE_SUBJECTS,
} from "@/features/history/states/partial-load-notice";
import { dateOfUnixSeconds, dayKey, groupByDay } from "@/lib/utils/time-format";

// Rows render a page at a time: thousands at once froze the tab for seconds.
const PAGE_SIZE = 100;

const dateOfEntry = (entry: FeedEntry) => dateOfUnixSeconds(entry.timestamp);

interface HistoryDayProps {
  id: string;
  items: FeedEntry[];
  title: string;
}

/** One day's rows; deleted ones close up and new ones open instead of jumping. */
const HistoryDay = ({ id, items, title }: HistoryDayProps) => {
  const rows = usePresence(items, (item) => item.key);
  return (
    <DaySection id={id} title={title}>
      {rows.map(({ item, key, phase }) => (
        <HistoryEntryRow item={item} key={key} phase={phase} />
      ))}
    </DaySection>
  );
};

function HistoryFeed({ entries }: { entries: FeedEntry[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const now = new Date();
  useFixWordSelection();
  const jumpTo = (key: string) => {
    const lastOfDay = entries.findLastIndex(
      (entry) => dayKey(dateOfEntry(entry)) === key
    );
    if (lastOfDay >= shown) {
      flushSync(() => setShown(lastOfDay + 1));
    }
    document
      .getElementById(dayGroupId(key))
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="flex flex-col gap-9">
      <WeekStrip
        days={weekActivity(entries.map(dateOfEntry), now)}
        onJump={jumpTo}
      />
      {groupByDay(entries.slice(0, shown), dateOfEntry, now).map((group) => (
        <HistoryDay
          id={dayGroupId(group.key)}
          items={group.items}
          key={group.key}
          title={group.label}
        />
      ))}
      {shown < entries.length ? (
        <OlderEntries
          onShowMore={() => setShown((count) => count + PAGE_SIZE)}
        />
      ) : null}
    </div>
  );
}

function LoadedFeed({
  entries,
  failures,
  filter,
}: {
  entries: FeedEntry[];
  failures: SourceFailure[];
  filter: FeedFilter;
}) {
  const retry = useHistorySourcesStore((state) => state.retry);
  const failed = failures.map((failure) => failure.source);
  if (entries.length === 0 && failures.length > 0) {
    return (
      <HistoryErrorState
        detail={failures[0]?.detail}
        onRetry={() => retry(failed)}
        subject={SOURCE_SUBJECTS[failed[0] ?? "dictations"]}
      />
    );
  }
  if (entries.length === 0) {
    return <HistoryEmptyState filter={filter} />;
  }
  return (
    <>
      {failures.length > 0 ? (
        <PartialLoadNotice failures={failures} onRetry={() => retry(failed)} />
      ) : null}
      <HistoryFeed entries={entries} key={filter} />
    </>
  );
}

/** All, Dictations, Typed or Captures: the entries of that kind, grouped by day. */
export function HistoryListPage({ filter }: { filter: FeedFilter }) {
  const dictations = useHistorySourcesStore((state) => state.dictations);
  const typed = useHistorySourcesStore((state) => state.typed);
  const captures = useHistorySourcesStore((state) => state.captures);
  const retry = useHistorySourcesStore((state) => state.retry);
  const view = combineSources(
    { captures, dictations, typed },
    sourcesFor(filter)
  );
  if (view.status === "error") {
    const failed = view.failures.map((failure) => failure.source);
    return (
      <HistoryErrorState
        detail={view.failures[0]?.detail}
        onRetry={() => retry(failed)}
        subject={
          failed.length === 1 && failed[0]
            ? SOURCE_SUBJECTS[failed[0]]
            : "your history"
        }
      />
    );
  }
  if (view.status === "loading") {
    // The week strip's height, then a day of rows: the feed lands without moving anything.
    return (
      <div className="flex flex-col gap-9">
        <div aria-hidden="true" className="h-[104px]" />
        <LoadingEntries label="Loading your history…" />
      </div>
    );
  }
  return (
    <LoadedFeed
      entries={feedFor(filter, view.sources)}
      failures={view.failures}
      filter={filter}
    />
  );
}
