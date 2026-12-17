import { z } from "zod";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";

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
  showsStageTrack: boolean;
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
          "always-on microphone",
        ],
        label: "Record",
      },
      {
        id: "transcribe",
        keywords: ["model", "language", "translate to English", "whisper"],
        label: "Transcribe",
      },
      {
        id: "fix-words",
        keywords: ["custom words", "dictionary", "spelling", "vocabulary"],
        label: "Fix words",
      },
      {
        id: "clean-up",
        keywords: ["cleanup", "post-processing", "on-device cleanup"],
        label: "Clean up",
      },
      {
        id: "paste",
        keywords: ["paste method", "clipboard"],
        label: "Paste",
      },
    ],
    showsStageTrack: true,
    subtitle: "What happens between ⌥ Space and your text.",
  },
  selection: {
    glyph: "wand",
    label: "Selection",
    pages: [
      {
        id: "keys",
        keywords: ["shortcut", "polish", "chat"],
        label: "Keys",
      },
      {
        id: "prompts",
        keywords: ["prompt", "voice commands"],
        label: "Prompts",
      },
      {
        id: "model",
        keywords: ["language model", "qwen", "gemma"],
        label: "Model",
      },
    ],
    showsStageTrack: false,
    subtitle: "Select text in any app, then press a key.",
  },
  history: {
    glyph: "history",
    label: "History",
    pages: [
      {
        id: "all",
        keywords: ["history"],
        label: "All",
      },
      {
        id: "dictations",
        keywords: ["transcriptions"],
        label: "Dictations",
      },
      {
        id: "typed",
        keywords: ["keyboard", "typed text"],
        label: "Typed",
      },
      {
        id: "captures",
        keywords: ["capture"],
        label: "Captures",
      },
      {
        id: "files",
        keywords: ["file transcription", "audio file", "video"],
        label: "Files",
      },
    ],
    showsStageTrack: false,
    subtitle: "Everything you dictated, typed or captured, kept on this Mac.",
  },
  meetings: {
    glyph: "people",
    label: "Meetings",
    pages: [
      {
        id: "live",
        keywords: ["record a meeting"],
        label: "Live",
      },
      {
        id: "past",
        keywords: ["transcript", "summary"],
        label: "Past",
      },
      {
        id: "settings",
        keywords: ["speakers", "diarization"],
        label: "Settings",
      },
    ],
    showsStageTrack: false,
    subtitle: "Records your mic and the call, then tells speakers apart.",
  },
  general: {
    glyph: "gear",
    label: "General",
    pages: [
      {
        id: "island",
        keywords: ["overlay"],
        label: "Island",
      },
      {
        id: "startup",
        keywords: [
          "launch at login",
          "start hidden",
          "theme",
          "appearance",
          "dark mode",
        ],
        label: "Startup",
      },
      {
        id: "sounds",
        keywords: ["sound", "volume", "output device", "mute"],
        label: "Sounds",
      },
      {
        id: "privacy",
        keywords: [
          "typed text tracking",
          "history size",
          "recordings",
          "retention",
        ],
        label: "Privacy",
      },
      {
        id: "storage",
        keywords: ["models", "disk space", "download"],
        label: "Storage",
      },
      {
        id: "advanced",
        keywords: ["debug", "logs", "log level", "data folder"],
        label: "Advanced",
      },
    ],
    showsStageTrack: false,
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

export const isTabId = (value: string): value is TabId =>
  Object.hasOwn(TABS, value);

export const isSubPageOf = <T extends TabId>(
  tab: T,
  value: string
): value is SubPageId<T> =>
  TABS[tab].pages.some((page: SubPageConfig) => page.id === value);

export const firstPageOf = <T extends TabId>(tab: T): SubPageId<T> => {
  const [first] = TABS[tab].pages;
  return first.id;
};

export interface Destination {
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
