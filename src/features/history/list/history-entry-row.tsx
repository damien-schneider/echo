import type { ReactNode } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import type { FeedEntry } from "@/features/history/feed/history-feed";
import { dateOfSeconds } from "@/features/history/feed/history-time";
import { EntryActions } from "@/features/history/list/entry-actions";
import type { TextSpan } from "@/features/history/list/fix-word";
import { FixWordRow } from "@/features/history/list/fix-word-row";
import {
  FIX_WORDS_ATTRIBUTE,
  useFixWordStore,
} from "@/features/history/list/fix-word-store";
import { PlayCapsule } from "@/features/history/playback/play-capsule";
import { usePlaybackStore } from "@/features/history/playback/playback-store";
import { useRecording } from "@/features/history/playback/use-recording";
import { WaveformScrubber } from "@/features/history/playback/waveform-scrubber";
import { clockTime } from "@/lib/utils/time-format";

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

function GlyphLead({ kind }: { kind: FeedEntry["kind"] }) {
  return (
    <span className="flex size-[30px] items-center justify-center text-e-fg-2">
      <DotIcon label={LEAD_LABELS[kind]} name={LEAD_GLYPHS[kind]} size={13} />
    </span>
  );
}

function DictationLead({
  entryId,
  fileName,
}: {
  entryId: number;
  fileName: string;
}) {
  const recording = useRecording(fileName);
  if (recording.status !== "ready") {
    return <GlyphLead kind="dictation" />;
  }
  return (
    <PlayCapsule
      duration={recording.duration}
      entryId={entryId}
      src={recording.src}
    />
  );
}

function EntryMeta({ item }: { item: FeedEntry }) {
  const saved = item.kind === "dictation" && item.entry.saved;
  return (
    <p className="flex flex-wrap items-center gap-1.5 text-[12px]">
      {item.app ? (
        <>
          <span className="font-medium text-e-fg-2">{item.app}</span>
          <span aria-hidden="true" className="text-e-fg-4">
            ·
          </span>
        </>
      ) : null}
      <time
        className="text-e-fg-3"
        dateTime={dateOfSeconds(item.timestamp).toISOString()}
      >
        {clockTime(dateOfSeconds(item.timestamp))}
      </time>
      {saved ? (
        <DotIcon
          className="text-e-fg-2"
          label="Starred"
          name="star-filled"
          size={11}
        />
      ) : null}
    </p>
  );
}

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

/** One History row: lead (play or kind glyph), text, meta, hover actions in reserved space. */
export function HistoryEntryRow({ item }: { item: FeedEntry }) {
  const fixing = useFixWordStore((state) =>
    state.target?.entryKey === item.key ? state.target.span : null
  );
  const clearFixing = useFixWordStore((state) => state.clear);
  const isPlaying = usePlaybackStore(
    (state) => item.kind === "dictation" && state.entryId === item.entry.id
  );
  const canFixWords = item.kind === "dictation" && item.text.trim() !== "";
  let lead: ReactNode = <GlyphLead kind={item.kind} />;
  if (item.kind === "dictation") {
    lead = (
      <DictationLead entryId={item.entry.id} fileName={item.entry.file_name} />
    );
  }
  return (
    <li className="group/entry flex gap-3.5 px-6 py-3.5">
      <div className="w-[62px] shrink-0">{lead}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
        <div className="flow-root">
          <div className="float-right -my-[7.5px] ml-3.5 flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/entry:opacity-100">
            <EntryActions item={item} />
          </div>
          <p
            className="whitespace-pre-wrap break-words text-[14px] text-e-fg-1 leading-[1.5]"
            {...(canFixWords ? { [FIX_WORDS_ATTRIBUTE]: item.key } : {})}
          >
            <EntryText fixing={fixing} text={item.text} />
          </p>
        </div>
        {fixing ? (
          <FixWordRow
            heard={item.text.slice(fixing.start, fixing.end)}
            onDone={clearFixing}
          />
        ) : null}
        <EntryMeta item={item} />
        {isPlaying ? <WaveformScrubber /> : null}
      </div>
    </li>
  );
}
