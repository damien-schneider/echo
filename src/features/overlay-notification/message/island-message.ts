import type { DotGlyphName } from "@/components/ui/dot-glyphs";

/// How the island reads a line: a fault, a finished job, or work still running.
export type IslandTone = "busy" | "done" | "warning";

export interface IslandMessage {
  glyph: DotGlyphName | null;
  hint: string | null;
  title: string;
}

const DASH_JOIN = " — ";
const SENTENCE_JOIN = /\.\s+(?=\S)/;
const SENTENCE_END = /[.!?…]$/;

const toneGlyph: Record<IslandTone, DotGlyphName | null> = {
  busy: null,
  done: "check",
  warning: "warning",
};

const asSentence = (text: string) => {
  const trimmed = text.trim();
  const capitalized = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  return SENTENCE_END.test(capitalized) ? capitalized : `${capitalized}.`;
};

const splitLine = (text: string): [string, string | null] => {
  const dash = text.indexOf(DASH_JOIN);
  if (dash > 0) {
    return [
      text.slice(0, dash),
      asSentence(text.slice(dash + DASH_JOIN.length)),
    ];
  }
  const [title, ...rest] = text.split(SENTENCE_JOIN);
  if (rest.length === 0 || title === undefined) {
    return [text, null];
  }
  return [title, asSentence(rest.join(". "))];
};

interface IslandMessageOptions {
  text: string;
  tone: IslandTone;
}

export const islandMessageFor = ({
  text,
  tone,
}: IslandMessageOptions): IslandMessage => {
  if (tone === "busy") {
    return { glyph: null, hint: null, title: text };
  }
  const [title, hint] = splitLine(text);
  return { glyph: toneGlyph[tone], hint, title };
};
