import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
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
} from "@/features/history/list/dictation-playback";
import { EntryActions } from "@/features/history/list/entry-actions";
import { clockTime, dateOfUnixSeconds } from "@/lib/utils/time-format";

const LEAD_GLYPHS: Record<FeedEntry["kind"], DotGlyphName> = {
  capture: "bookmark",
  dictation: "microphone",
  typed: "keyboard",
};

const LEAD_LABELS: Record<FeedEntry["kind"], string> = {
  capture: "Capture",
  dictation: "Dictation",
  typed: "Typed",
};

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

function EntryMeta({ item }: { item: FeedEntry }) {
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
      ]}
    />
  );
}

/** One History row: play pill or kind glyph, text, meta, hover actions over the first line's end. */
export function HistoryEntryRow({
  item,
  phase,
}: {
  item: FeedEntry;
  phase?: PresencePhase;
}) {
  const fixing = useFixWordStore((state) =>
    state.target?.entryKey === item.key ? state.target.span : null
  );
  const clearFixing = useFixWordStore((state) => state.clear);
  const canFixWords = item.kind === "dictation" && item.text.trim() !== "";
  return (
    <ListRow
      actions={<EntryActions item={item} />}
      lead={
        item.kind === "dictation" ? (
          <DictationLead
            entryId={item.entry.id}
            fileName={item.entry.file_name}
          />
        ) : (
          <LeadGlyph
            glyph={LEAD_GLYPHS[item.kind]}
            label={LEAD_LABELS[item.kind]}
          />
        )
      }
      phase={phase}
    >
      <p
        className="whitespace-pre-wrap break-words text-[14px] text-e-fg-1 leading-[1.5]"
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
      <div className="flex flex-col">
        <EntryMeta item={item} />
        {item.kind === "dictation" ? (
          <DictationScrubber
            entryId={item.entry.id}
            fileName={item.entry.file_name}
          />
        ) : null}
      </div>
    </ListRow>
  );
}
