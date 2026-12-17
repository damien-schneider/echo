import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/whisper-desktop")({
  component: WhisperDesktopPage,
  head: () => ({
    meta: [
      {
        title:
          "Echo vs Whisper Desktop — Better Whisper App for Daily Dictation",
      },
      {
        content:
          "Echo is the best Whisper app for Mac and Windows daily use. Global shortcuts, auto-paste, VAD, LLM refinement, and a polished UI — all free and offline.",
        name: "description",
      },
      {
        content:
          "Echo vs Whisper Desktop — Better Whisper App for Daily Dictation",
        property: "og:title",
      },
      {
        content:
          "Echo is the best Whisper app for Mac and Windows daily use. Global shortcuts, auto-paste, VAD, LLM refinement, and a polished UI — all free and offline.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Free (but limited functionality)",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "None — manual UI interaction only",
    echo: "Push-to-talk from any app",
    echoPositive: true,
    feature: "Global Shortcuts",
  },
  {
    competitor: "Copy-paste workflow required",
    echo: "Instantly pastes into focused app",
    echoPositive: true,
    feature: "Auto-Paste",
  },
  {
    competitor: "No VAD support",
    echo: "Built-in VAD, stops on silence",
    echoPositive: true,
    feature: "Voice Activity Detection",
  },
  {
    competitor: "Raw Whisper output only",
    echo: "Optional AI refinement of transcripts",
    echoPositive: true,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "100% local processing",
    echo: "100% local processing",
    echoPositive: false,
    feature: "Offline / Private",
  },
  {
    competitor: "Open source (MIT)",
    echo: "MIT License",
    echoPositive: false,
    feature: "Open Source",
  },
  {
    competitor: "macOS, Windows",
    echo: "macOS, Windows, Linux",
    echoPositive: true,
    feature: "Platforms",
  },
  {
    competitor: "Whisper models, manual setup",
    echo: "Whisper Small, Medium, or Large with in-app downloads",
    echoPositive: true,
    feature: "Model Selection",
  },
  {
    competitor: "Functional but minimal",
    echo: "Modern, animated, system-aware",
    echoPositive: true,
    feature: "UI Polish",
  },
  {
    competitor: "Less actively maintained",
    echo: "Actively developed with regular updates",
    echoPositive: true,
    feature: "Active Maintenance",
  },
  {
    competitor: "More technical setup required",
    echo: "Download and run — no config needed",
    echoPositive: true,
    feature: "Setup Complexity",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Assign a keyboard shortcut and dictate into any app — email, Slack, docs, code editors. Echo auto-pastes the transcript the moment you finish speaking, with no manual copying.",
    title: "Global Shortcuts & Auto-Paste",
  },
  {
    description:
      "Echo detects when you stop speaking and automatically ends the recording session. No need to manually hit stop — just speak naturally and Echo handles the rest.",
    title: "Voice Activity Detection",
  },
  {
    description:
      "Optionally run your transcript through a local LLM to fix punctuation, remove filler words, or reformat text. Whisper Desktop gives you raw output; Echo gives you polished results.",
    title: "LLM Refinement",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Where Echo goes further",
  competitor: "Whisper Desktop",
  ctaText:
    "Echo turns Whisper into a real daily dictation tool. Free, open-source, and 100% offline.",
  ctaTitle: "Ready to upgrade your Whisper experience?",
  highlights: [
    "Global Shortcuts",
    "Auto-Paste",
    "VAD",
    "LLM Refinement",
    "Polished UI",
    "Active Development",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Whisper Desktop gets the model right but stops short of making it usable
      day-to-day. Echo adds global shortcuts, instant auto-paste, voice activity
      detection, and LLM-powered refinement — turning Whisper into a seamless
      dictation workflow you'll actually reach for.
    </p>
  ),
  muted: "for daily dictation",
  rows,
  title: "The best Whisper app",
};

function WhisperDesktopPage() {
  return <ComparePage content={content} />;
}
