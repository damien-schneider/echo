import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/apple-dictation")({
  component: AppleDictationPage,
  head: () => ({
    meta: [
      {
        title:
          "Echo vs Apple Dictation — Open-Source Alternative with More Control",
      },
      {
        content:
          "Echo beats Apple Dictation with Whisper accuracy, cross-platform support, file transcription, LLM refinement, and full open-source transparency. Free on Mac, Windows, Linux.",
        name: "description",
      },
      {
        content:
          "Echo vs Apple Dictation — Open-Source Alternative with More Control",
        property: "og:title",
      },
      {
        content:
          "Echo beats Apple Dictation with Whisper accuracy, cross-platform support, file transcription, LLM refinement, and full open-source transparency. Free on Mac, Windows, Linux.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Free (macOS only)",
    echo: "Free forever",
    echoPositive: false,
    feature: "Price",
  },
  {
    competitor: "macOS only",
    echo: "macOS, Windows, Linux",
    echoPositive: true,
    feature: "Platforms",
  },
  {
    competitor: "Older CMU Sphinx / limited Apple model",
    echo: "OpenAI Whisper (state-of-the-art)",
    echoPositive: true,
    feature: "Speech Model Quality",
  },
  {
    competitor: "Enhanced Dictation offline; standard uses Apple servers",
    echo: "100% local — always offline",
    echoPositive: true,
    feature: "Offline Processing",
  },
  {
    competitor: "Proprietary Apple software",
    echo: "MIT License — fully auditable",
    echoPositive: true,
    feature: "Open Source",
  },
  {
    competitor: "Live dictation only, no file support",
    echo: "Transcribe audio and video files",
    echoPositive: true,
    feature: "File Transcription",
  },
  {
    competitor: "Not available",
    echo: "Optional AI refinement",
    echoPositive: true,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "No model choice",
    echo: "Whisper Small, Medium, or Large",
    echoPositive: true,
    feature: "Model Selection",
  },
  {
    competitor: "Limited Apple-supported languages",
    echo: "Whisper supports 100 languages",
    echoPositive: true,
    feature: "100 Language Support",
  },
  {
    competitor: "Tied to Apple ecosystem",
    echo: "Never required",
    echoPositive: true,
    feature: "Account / Apple ID",
  },
  {
    competitor: "System shortcut only (Fn key)",
    echo: "Custom shortcut, pastes anywhere",
    echoPositive: true,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Apple platform only",
    echo: "None — cross-platform, open standard",
    echoPositive: true,
    feature: "Ecosystem Lock-in",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Apple's Enhanced Dictation relies on an older CMU Sphinx-based model. Echo uses OpenAI Whisper — a modern transformer model trained on 680,000 hours of audio, with dramatically better accuracy across accents, domains, and languages.",
    title: "Far Superior Accuracy",
  },
  {
    description:
      "Apple Dictation is macOS-only. Echo runs natively on macOS, Windows, and Linux. If you ever leave Apple's ecosystem, your workflow comes with you — no migration, no friction.",
    title: "Cross-Platform Freedom",
  },
  {
    description:
      "Apple Dictation only works live while you type. Echo can transcribe existing audio and video files, then optionally pass the result through a local LLM to clean up punctuation, remove filler words, and polish the output.",
    title: "File Transcription & LLM Refinement",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why switch from Apple Dictation",
  competitor: "Apple Dictation",
  ctaText:
    "Better accuracy, more platforms, file transcription — and still 100% offline and free.",
  ctaTitle: "Ready to move beyond Apple Dictation?",
  highlights: [
    "Accuracy",
    "Cross-Platform",
    "File Transcription",
    "Open Source",
    "100 Languages",
    "LLM Refinement",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Apple Dictation is convenient on macOS, but it's locked to the Apple
      ecosystem, uses an older speech model, and can't transcribe files. Echo
      brings state-of-the-art Whisper accuracy, cross- platform support, and
      open-source transparency — with no Apple ID required.
    </p>
  ),
  muted: "with more control",
  rows,
  title: "Open-source dictation",
};

function AppleDictationPage() {
  return <ComparePage content={content} />;
}
