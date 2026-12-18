import type { MeetingSegment } from "@/lib/types";
import { formatClockMs } from "@/lib/utils/time-format";

type SpeakerLine = Pick<
  MeetingSegment,
  "audio_source" | "end_ms" | "speaker_label" | "start_ms"
>;

// Labels the backend writes: "Speaker n" on the mic, "Guest n" on the call; live lines have no number.
const DEFAULT_LABEL = /^(?:Speaker|Guest)(?: (\d+))?$/;

const speakerKey = (line: SpeakerLine) =>
  `${line.audio_source}:${line.speaker_label}`;

const defaultLabelNumber = (label: string) => {
  const match = DEFAULT_LABEL.exec(label);
  if (!match) {
    return null;
  }
  return match[1] ?? "";
};

const withNumber = (name: string, number: string) =>
  number === "" ? name : `${name} ${number}`;

const highestCallNumber = (lines: readonly SpeakerLine[]) =>
  Math.max(
    0,
    ...lines
      .filter((line) => line.audio_source !== "mic")
      .map((line) => Number(defaultLabelNumber(line.speaker_label)) || 0)
  );

/** Display names: the lone mic voice is You, other voices Speaker n (room voices after the call's), renamed speakers keep their name. */
export const speakerNamer = (lines: readonly SpeakerLine[]) => {
  const micVoices = new Set(
    lines
      .filter((line) => line.audio_source === "mic")
      .map((line) => line.speaker_label)
  );
  const roomOffset = highestCallNumber(lines);
  return (line: SpeakerLine) => {
    const number = defaultLabelNumber(line.speaker_label);
    if (number === null) {
      return line.speaker_label;
    }
    if (line.audio_source !== "mic") {
      return withNumber("Speaker", number);
    }
    if (micVoices.size <= 1) {
      return "You";
    }
    return withNumber("Speaker", number && String(roomOffset + Number(number)));
  };
};

/** "You · 12:04": who spoke and when, over a transcript line and in copied text. */
export const speakerStamp = (speaker: string, startMs: number) =>
  `${speaker} · ${formatClockMs(startMs)}`;

export const speakerCount = (lines: readonly SpeakerLine[]) =>
  new Set(lines.map(speakerKey)).size;

const speechMs = (lines: readonly SpeakerLine[], source: string) =>
  lines
    .filter((line) => line.audio_source === source)
    .reduce((sum, line) => sum + Math.max(0, line.end_ms - line.start_ms), 0);

/** Percent of the speech that came from the mic; null until both sides have spoken. */
export const talkShare = (lines: readonly SpeakerLine[]) => {
  const mine = speechMs(lines, "mic");
  const theirs = speechMs(lines, "system");
  if (mine === 0 || theirs === 0) {
    return null;
  }
  return Math.round((mine / (mine + theirs)) * 100);
};

export interface SpeakerTurn {
  endMs: number;
  startMs: number;
}

export interface SpeakerLane {
  key: string;
  name: string;
  turns: SpeakerTurn[];
}

/** One lane per voice for the playback timeline, You first. */
export const speakerLanes = (lines: readonly SpeakerLine[]): SpeakerLane[] => {
  const name = speakerNamer(lines);
  const lanes = new Map<string, SpeakerLane>();
  const ordered = [...lines].sort((a, b) => a.start_ms - b.start_ms);
  for (const line of ordered) {
    const key = speakerKey(line);
    const lane = lanes.get(key) ?? { key, name: name(line), turns: [] };
    lane.turns.push({ endMs: line.end_ms, startMs: line.start_ms });
    lanes.set(key, lane);
  }
  return [...lanes.values()].sort(
    (a, b) => Number(b.name === "You") - Number(a.name === "You")
  );
};
