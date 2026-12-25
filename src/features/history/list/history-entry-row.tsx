import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import type { PresencePhase } from "@/features/controls/presence";
import { LeadGlyph, ListRow } from "@/features/entry-list/list-row";
import { MetaLine } from "@/features/entry-list/meta-line";
import type { FeedEntry } from "@/features/history/feed/history-feed";
import type { TextSpan } from "@/features/history/fix-word/fix-word";
import { FixWordRow } from "@/features/history/fix-word/fix-word-row";
import {
  FIX_WORDS_ATTRIBUTE,
  useFixWordStore,
} from "@/features/history/fix-word/fix-word-store";
import {
  DictationLead,
  DictationScrubber,
  useDictationLength,
} from "@/features/history/list/dictation-playback";
import { EntryActions } from "@/features/history/list/entry-actions";
import {
  clockTime,
  dateOfUnixSeconds,
  formatClock,
} from "@/lib/utils/time-format";

// A dictation leads with its play button; the others with what they are.
const KIND_LEADS = {
  capture: { glyph: "bookmark", label: "Capture" },
  typed: { glyph: "keyboard", label: "Typed" },
} as const satisfies Record<
  Exclude<FeedEntry["kind"], "dictation">,
  { glyph: DotGlyphName; label: string }
>;

function EntryText({
  text,
  fixing,
}: {
  text: string;
  fixing: TextSpan | null;
}) {
  if (!text.trim()) {
    return (
      <span className="text-e-fg-3">
        Nothing was heard. Retranscribe to try again.
      </span>
    );
  }
  if (!fixing) {
    return text;
  }
  return (
    <>
      {text.slice(0, fixing.start)}
      <mark className="rounded-[4px] bg-e-haze-2 px-[3px] text-e-fg-1">
        {text.slice(fixing.start, fixing.end)}
      </mark>
      {text.slice(fixing.end)}
    </>
  );
}

interface EntryMetaProps {
  item: FeedEntry;
  /** Seconds of the recording; 0 while unknown or without one. */
  length?: number;
}

function EntryMeta({ item, length = 0 }: EntryMetaProps) {
  const date = dateOfUnixSeconds(item.timestamp);
  const starred = item.kind === "dictation" && item.entry.saved;
  return (
    <MetaLine
      lead={item.app}
      marks={
        starred ? (
          <DotIcon
            className="text-e-fg-2"
            label="Starred"
            name="star-filled"
            size={11}
          />
        ) : null
      }
      parts={[
        <time dateTime={date.toISOString()} key="time">
          {clockTime(date)}
        </time>,
        length > 0 ? formatClock(length) : null,
      ]}
    />
  );
}

interface EntryRowProps extends EntryMetaProps {
  below?: ReactNode;
  lead: ReactNode;
  phase?: PresencePhase;
}

function EntryRow({ below, item, lead, length, phase }: EntryRowProps) {
  const fixing = useFixWordStore((state) =>
    state.target?.entryKey === item.key ? state.target.span : null
  );
  const clearFixing = useFixWordStore((state) => state.clear);
  const canFixWords = item.kind === "dictation" && item.text.trim() !== "";
  return (
    <ListRow
      actions={<EntryActions item={item} />}
      below={below}
      lead={lead}
      meta={<EntryMeta item={item} length={length} />}
      phase={phase}
    >
      <p
        className="type-body-sm whitespace-pre-wrap break-words text-e-fg-1"
        {...(canFixWords ? { [FIX_WORDS_ATTRIBUTE]: item.key } : {})}
      >
        <EntryText fixing={fixing} text={item.text} />
      </p>
      {fixing ? (
        <FixWordRow
          heard={item.text.slice(fixing.start, fixing.end)}
          onDone={clearFixing}
        />
      ) : null}
    </ListRow>
  );
}

interface DictationRowProps {
  item: Extract<FeedEntry, { kind: "dictation" }>;
  phase?: PresencePhase;
}

function DictationRow({ item, phase }: DictationRowProps) {
  const recording = { entryId: item.entry.id, fileName: item.entry.file_name };
  const length = useDictationLength(recording);
  return (
    <EntryRow
      below={<DictationScrubber {...recording} />}
      item={item}
      lead={<DictationLead {...recording} />}
      length={length}
      phase={phase}
    />
  );
}

interface HistoryEntryRowProps {
  item: FeedEntry;
  phase?: PresencePhase;
}

/** One History entry; a dictation also plays back. */
export const HistoryEntryRow = ({ item, phase }: HistoryEntryRowProps) =>
  item.kind === "dictation" ? (
    <DictationRow item={item} phase={phase} />
  ) : (
    <EntryRow
      item={item}
      lead={<LeadGlyph {...KIND_LEADS[item.kind]} />}
      phase={phase}
    />
  );
