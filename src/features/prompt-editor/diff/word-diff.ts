type DiffKind = "added" | "kept" | "removed";

export interface DiffPart {
  kind: DiffKind;
  text: string;
}

export type WordDiff =
  | { kind: "edited"; parts: DiffPart[] }
  | { kind: "rewritten" }
  | { kind: "same" };

/** Under this share of words kept, struck and added words read worse than the new text alone. */
const MIN_KEPT_SHARE = 0.3;

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

const words = new Intl.Segmenter(undefined, { granularity: "word" });

const segmentsOf = (text: string) =>
  [...words.segment(text)].map(({ segment }) => segment);

const isBlank = (text: string) => text.trim() === "";

/** Longest common run of segments from each pair of positions to the end. */
const commonLengths = (before: readonly string[], after: readonly string[]) => {
  const width = after.length + 1;
  const lengths = new Uint16Array((before.length + 1) * width);
  for (let row = before.length - 1; row >= 0; row -= 1) {
    for (let column = after.length - 1; column >= 0; column -= 1) {
      const below = lengths[(row + 1) * width + column] ?? 0;
      const right = lengths[row * width + column + 1] ?? 0;
      const diagonal = lengths[(row + 1) * width + column + 1] ?? 0;
      lengths[row * width + column] =
        before[row] === after[column] ? diagonal + 1 : Math.max(below, right);
    }
  }
  return (row: number, column: number) => lengths[row * width + column] ?? 0;
};

const segmentDiff = (
  before: readonly string[],
  after: readonly string[]
): DiffPart[] => {
  const commonFrom = commonLengths(before, after);
  const parts: DiffPart[] = [];
  let row = 0;
  let column = 0;
  while (row < before.length || column < after.length) {
    const removed = before[row];
    const added = after[column];
    if (removed !== undefined && removed === added) {
      parts.push({ kind: "kept", text: removed });
      row += 1;
      column += 1;
    } else if (
      added === undefined ||
      (removed !== undefined &&
        commonFrom(row + 1, column) >= commonFrom(row, column + 1))
    ) {
      parts.push({ kind: "removed", text: removed ?? "" });
      row += 1;
    } else {
      parts.push({ kind: "added", text: added });
      column += 1;
    }
  }
  return parts;
};

/** A space between two changed words changes with them, so a phrase reads as one change. */
const withJoinedSpaces = (parts: readonly DiffPart[]): DiffPart[] =>
  parts.flatMap((part, index): DiffPart[] => {
    const previous = parts[index - 1];
    const next = parts[index + 1];
    const isBetweenChanges =
      part.kind === "kept" &&
      isBlank(part.text) &&
      previous !== undefined &&
      next !== undefined &&
      previous.kind !== "kept" &&
      next.kind !== "kept";
    return isBetweenChanges
      ? [
          { kind: "removed", text: part.text },
          { kind: "added", text: part.text },
        ]
      : [part];
  });

/** One removed and one added run per change, in that order. */
const mergedParts = (parts: readonly DiffPart[]): DiffPart[] => {
  const merged: DiffPart[] = [];
  let removed = "";
  let added = "";
  const closeChange = () => {
    if (removed !== "") {
      merged.push({ kind: "removed", text: removed });
    }
    if (added !== "") {
      merged.push({ kind: "added", text: added });
    }
    removed = "";
    added = "";
  };
  for (const { kind, text } of parts) {
    if (kind === "removed") {
      removed += text;
    } else if (kind === "added") {
      added += text;
    } else {
      closeChange();
      const last = merged.at(-1);
      if (last?.kind === "kept") {
        last.text += text;
      } else {
        merged.push({ kind, text });
      }
    }
  }
  closeChange();
  return merged;
};

const wordCount = (segments: readonly string[]) =>
  segments.filter((segment) => LETTER_OR_DIGIT.test(segment)).length;

const keptShare = (parts: readonly DiffPart[], longest: number) =>
  wordCount(
    parts.filter(({ kind }) => kind === "kept").map(({ text }) => text)
  ) / Math.max(longest, 1);

export const wordDiff = (before: string, after: string): WordDiff => {
  if (before === after) {
    return { kind: "same" };
  }
  const beforeSegments = segmentsOf(before);
  const afterSegments = segmentsOf(after);
  const parts = segmentDiff(beforeSegments, afterSegments);
  const longest = Math.max(wordCount(beforeSegments), wordCount(afterSegments));
  return keptShare(parts, longest) < MIN_KEPT_SHARE
    ? { kind: "rewritten" }
    : { kind: "edited", parts: mergedParts(withJoinedSpaces(parts)) };
};
