import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { z } from "zod";

interface SubPageConfig {
  id: string;
  /** Settings the sub-page holds, so search finds it by what it changes. */
  keywords: readonly string[];
  label: string;
}

interface TabConfig {
  glyph: DotGlyphName;
  label: string;
  pages: readonly SubPageConfig[];
  /** {shortcut}, {device} and {select} become the Dictate keys, "this Mac" and "Select" or "Copy". */
  subtitle: string;
}

export const TABS = {
  dictate: {
    glyph: "microphone",
    label: "Dictate",
    pages: [
      {
        id: "record",
        keywords: [
          "shortcut",
          "microphone",
          "push to talk",
          "hold to talk",
          "always-on microphone",
          "keep it ready",
          "lid closed",
          "clamshell",
        ],
        label: "Record",
      },
      {
        id: "transcribe",
        keywords: [
          "model",
          "download",
          "language",
          "translate to English",
          "whisper",
        ],
        label: "Transcribe",
      },
      {
        id: "fix-words",
        keywords: [
          "your words",
          "custom words",
          "spelling fixes",
          "misheard words",
          "dictionary",
          "spelling",
          "vocabulary",
          "on-device cleanup",
        ],
        label: "Fix words",
      },
      {
        id: "clean-up",
        keywords: ["cleanup", "post-processing", "clean-up style", "rewrite"],
        label: "Clean up",
      },
      {
        id: "paste",
        keywords: [
          "paste method",
          "clipboard",
          "how text arrives",
          "type it out",
          "copy only",
        ],
        label: "Paste",
      },
    ],
    subtitle: "What happens between {shortcut} and your text.",
  },
  selection: {
    glyph: "wand",
    label: "Selection",
    pages: [
      {
        id: "keys",
        keywords: [
          "shortcut",
          "polish",
          "chat",
          "polish prompt",
          "chat prompt",
          "shift twice",
          "save selection",
        ],
        label: "Keys",
      },
      {
        id: "prompts",
        keywords: ["prompt", "new prompt", "instruction"],
        label: "Prompts",
      },
      {
        id: "tools",
        keywords: [
          "voice commands",
          "speak replies",
          "open apps",
          "notes",
          "web search",
          "tool pack",
          "new tool",
          "automation",
        ],
        label: "Tools",
      },
      {
        id: "model",
        keywords: [
          "language model",
          "choose model",
          "rewriting model",
          "qwen",
          "gemma",
          "minicpm",
          "meeting summaries",
        ],
        label: "Model",
      },
    ],
    subtitle: "{select} text in any app, then press a key.",
  },
  history: {
    glyph: "history",
    label: "History",
    pages: [
      {
        id: "all",
        keywords: ["history", "recordings folder", "starred", "week"],
        label: "All",
      },
      {
        id: "dictations",
        keywords: [
          "transcriptions",
          "play recording",
          "retranscribe",
          "add to words",
        ],
        label: "Dictations",
      },
      {
        id: "typed",
        keywords: ["keyboard", "typed text", "clear typed text"],
        label: "Typed",
      },
      {
        id: "captures",
        keywords: ["capture", "saved selection", "shift twice"],
        label: "Captures",
      },
      {
        id: "files",
        keywords: [
          "file transcription",
          "audio file",
          "video",
          "drop a file",
          "ffmpeg",
        ],
        label: "Files",
      },
    ],
    subtitle: "Everything Echo keeps stays on {device}.",
  },
  meetings: {
    glyph: "people",
    label: "Meetings",
    pages: [
      {
        id: "live",
        keywords: ["record a meeting", "start meeting", "new meeting"],
        label: "Live",
      },
      {
        id: "past",
        keywords: ["transcript", "summary", "export", "retranscribe"],
        label: "Past",
      },
      {
        id: "settings",
        keywords: [
          "speakers",
          "diarization",
          "call audio",
          "system audio",
          "voxtral",
          "sortformer",
        ],
        label: "Settings",
      },
    ],
    subtitle: "Records your mic and the call, then tells speakers apart.",
  },
  general: {
    glyph: "gear",
    label: "General",
    pages: [
      {
        id: "island",
        keywords: ["overlay", "show the island", "dock", "screen edge"],
        label: "Island",
      },
      {
        id: "startup",
        keywords: [
          "launch at login",
          "open the window at launch",
          "start hidden",
          "theme",
          "appearance",
          "dark mode",
          "light mode",
        ],
        label: "Startup",
      },
      {
        id: "sounds",
        keywords: [
          "recording sounds",
          "sound",
          "volume",
          "play through",
          "output device",
          "mute other audio",
        ],
        label: "Sounds",
      },
      {
        id: "privacy",
        keywords: [
          "typed text",
          "accessibility",
          "skip these apps",
          "save after a pause",
          "history size",
          "delete entries",
          "recordings folder",
          "retention",
        ],
        label: "Privacy",
      },
      {
        id: "storage",
        keywords: ["models", "disk space", "download", "remove model"],
        label: "Storage",
      },
      {
        id: "advanced",
        keywords: [
          "custom words",
          "correction strength",
          "debug logging",
          "log level",
          "log folder",
          "app data folder",
          "files from older versions",
        ],
        label: "Advanced",
      },
    ],
    subtitle: "Settings shared by every feature.",
  },
} as const satisfies Record<string, TabConfig>;

export type TabId = keyof typeof TABS;
export type SubPageId<T extends TabId = TabId> =
  (typeof TABS)[T]["pages"][number]["id"];

/** Tabs in the notch, left to right; General sits apart in its own round notch. */
export const NOTCH_TABS = [
  "dictate",
  "selection",
  "history",
  "meetings",
] as const satisfies readonly TabId[];

export const TAB_IDS = [
  ...NOTCH_TABS,
  "general",
] as const satisfies readonly TabId[];

const isTabId = (value: string): value is TabId => Object.hasOwn(TABS, value);

const isSubPageOf = <T extends TabId>(
  tab: T,
  value: string
): value is SubPageId<T> =>
  TABS[tab].pages.some((page: SubPageConfig) => page.id === value);

export const firstPageOf = <T extends TabId>(tab: T): SubPageId<T> => {
  const [first] = TABS[tab].pages;
  return first.id;
};

interface Destination {
  page?: string;
  tab: TabId;
}

const DestinationSchema = z.string().regex(/^[a-z]+(\/[a-z-]+)?$/);

/** `open-settings-section` payloads read "<tab>" or "<tab>/<sub-page>", e.g. "general/storage". */
export const parseDestination = (payload: unknown): Destination | null => {
  const parsed = DestinationSchema.safeParse(payload);
  if (!parsed.success) {
    return null;
  }
  const [tab, page] = parsed.data.split("/");
  if (!(tab && isTabId(tab))) {
    return null;
  }
  if (page === undefined) {
    return { tab };
  }
  return isSubPageOf(tab, page) ? { page, tab } : null;
};
