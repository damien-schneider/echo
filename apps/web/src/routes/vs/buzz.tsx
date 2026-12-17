import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/buzz")({
  component: BuzzPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs Buzz — Better Whisper GUI for Daily Dictation",
      },
      {
        content:
          "Buzz is great for file transcription. Echo adds global auto-paste dictation, VAD, and LLM post-processing for a true speak-and-it-types workflow. Both free and open source.",
        name: "description",
      },
      {
        content: "Echo vs Buzz — Better Whisper GUI for Daily Dictation",
        property: "og:title",
      },
      {
        content:
          "Buzz is great for file transcription. Echo adds global auto-paste dictation, VAD, and LLM post-processing for a true speak-and-it-types workflow. Both free and open source.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Free forever",
    echo: "Free forever",
    echoPositive: false,
    feature: "Price",
  },
  {
    competitor: "MIT License (github.com/chidiwilliams/buzz)",
    echo: "MIT License",
    echoPositive: false,
    feature: "Open Source",
  },
  {
    competitor: "macOS, Windows, Linux",
    echo: "macOS, Windows, Linux",
    echoPositive: false,
    feature: "Platforms",
  },
  {
    competitor: "Never",
    echo: "Never",
    echoPositive: false,
    feature: "Account Required",
  },
  {
    competitor: "Limited — no clean global dictation",
    echo: "Yes — speak and it types in any app",
    echoPositive: true,
    feature: "Global Shortcut + Auto-Paste",
  },
  {
    competitor: "Manual recording",
    echo: "Yes — auto-detects speech",
    echoPositive: true,
    feature: "Voice Activity Detection",
  },
  {
    competitor: "Not available",
    echo: "Yes — optional AI refinement",
    echoPositive: true,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "100% local (multiple backends)",
    echo: "100% local",
    echoPositive: false,
    feature: "Offline Processing",
  },
  {
    competitor: "Whisper, whisper.cpp, faster-whisper, HuggingFace, OpenAI API",
    echo: "Local Whisper with three model sizes",
    echoPositive: false,
    feature: "Whisper Backends",
  },
  {
    competitor: "1000+ languages via Meta MMS models",
    echo: "100 languages via Whisper",
    echoPositive: false,
    feature: "Language Support",
  },
  {
    competitor: "SRT, VTT, TXT, and more",
    echo: "Not available",
    echoPositive: false,
    feature: "Export Formats",
  },
  {
    competitor: "Yes",
    echo: "Not available",
    echoPositive: false,
    feature: "Batch File Processing",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Buzz is excellent for transcribing files — but the workflow Echo is built for is different: press shortcut, speak, it types directly into your email, code editor, or document. This 'speak and it types' flow is Echo's core purpose.",
    title: "Designed for Daily Dictation",
  },
  {
    description:
      "Echo's global shortcut triggers dictation and automatically pastes the result into whatever app has focus. No copy-paste step, no switching windows. Buzz doesn't offer this out of the box.",
    title: "Auto-Paste Into Any App",
  },
  {
    description:
      "Echo automatically detects when you start and stop speaking using VAD, then optionally passes your transcription through a local LLM to clean up punctuation and remove filler words. Buzz requires manual recording controls.",
    title: "Voice Activity Detection + LLM",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why Echo for daily voice dictation",
  competitor: "Buzz",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch?",
  highlights: [
    "Auto-Paste Dictation",
    "Voice Activity Detection",
    "LLM Post-Processing",
    "Simpler UX",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Buzz is a capable open-source Whisper GUI for transcribing files — with
      impressive model backend support and export options. Echo is built for the
      "speak and it types for you" workflow: global shortcut, auto-paste, VAD,
      and LLM refinement, optimized for daily dictation.
    </p>
  ),
  muted: "different use cases",
  note: 'Buzz is great for transcribing files. Echo is designed for the "speak and it types for you" workflow.',
  rows,
  title: "Two great open-source tools",
};

function BuzzPage() {
  return <ComparePage content={content} />;
}
