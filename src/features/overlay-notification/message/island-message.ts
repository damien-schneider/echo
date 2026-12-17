import type { DotGlyphName } from "@/components/ui/dot-glyphs";

/// How the island reads a line: a fault, a finished job, or work still running.
export type IslandTone = "busy" | "done" | "warning";

export interface IslandMessage {
  glyph: DotGlyphName | null;
  hint: string | null;
  title: string;
}

interface WordedMessage {
  glyph: DotGlyphName | null;
  hint: string;
  title: string;
}

// Rust's sentences, reworded to the design; anything else falls back to the generic split
const DESIGN_WORDING: Record<string, WordedMessage> = {
  "Allow Echo in Accessibility settings to paste — your text is on the clipboard":
    {
      glyph: "warning",
      hint: "Your text is on the clipboard.",
      title: "Allow Echo in Accessibility to paste",
    },
  "Allow microphone access in the dialog to dictate": {
    glyph: "microphone",
    hint: "Echo needs it to dictate.",
    title: "Allow microphone access in the dialog",
  },
  "Microphone enabled — press the shortcut again": {
    glyph: "check",
    hint: "Press the shortcut again.",
    title: "Microphone enabled",
  },
  "No sound detected — check mic access": {
    glyph: "warning",
    hint: "Check mic access or a hardware mute.",
    title: "No sound detected",
  },
  "No speech detected": {
    glyph: "info",
    hint: "Nothing was heard.",
    title: "No speech detected",
  },
  "No speech detected — kept in History": {
    glyph: "info",
    hint: "The audio is kept in History.",
    title: "No speech detected",
  },
  "No text selected": {
    glyph: null,
    hint: "Select text, then press the shortcut again.",
    title: "No selected text was copied",
  },
  "Still finishing the previous dictation — try again in a moment": {
    glyph: "waveform",
    hint: "Try again in a moment.",
    title: "Still finishing the previous dictation",
  },
  "Stopped before the microphone was ready": {
    glyph: "info",
    hint: "Nothing was recorded.",
    title: "Stopped before the microphone was ready",
  },
};

const MISSING_MODEL = /^Download the (.+) model to dictate$/;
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
  const worded = DESIGN_WORDING[text];
  if (worded) {
    return worded;
  }
  const model = MISSING_MODEL.exec(text);
  if (model) {
    return {
      glyph: "download",
      hint: "Dictation needs a speech model.",
      title: `Download the ${model[1]} model`,
    };
  }
  if (tone === "busy") {
    return { glyph: null, hint: null, title: text };
  }
  const [title, hint] = splitLine(text);
  return { glyph: toneGlyph[tone], hint, title };
};
