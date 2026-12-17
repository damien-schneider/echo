import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/dragon")({
  component: DragonPage,
  head: () => ({
    meta: [
      {
        title:
          "Echo vs Dragon Dictate — Free Open-Source Alternative to Dragon",
      },
      {
        content:
          "Dragon Dictate costs $699 and only works on Windows. Echo is free, works on macOS, Windows, and Linux, and uses modern AI that matches Dragon's accuracy.",
        name: "description",
      },
      {
        content:
          "Echo vs Dragon Dictate — Free Open-Source Alternative to Dragon",
        property: "og:title",
      },
      {
        content:
          "Dragon Dictate costs $699 and only works on Windows. Echo is free, works on macOS, Windows, and Linux, and uses modern AI that matches Dragon's accuracy.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "$699 (Professional) · $799 (Legal)",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "Windows only (Mac support discontinued 2018)",
    echo: "macOS, Windows, Linux",
    echoPositive: true,
    feature: "Platforms",
  },
  {
    competitor: "Proprietary closed source",
    echo: "MIT License — fully auditable",
    echoPositive: true,
    feature: "Open Source",
  },
  {
    competitor: "License activation required",
    echo: "Never required",
    echoPositive: true,
    feature: "Account / Activation",
  },
  {
    competitor: "Yes — local processing",
    echo: "100% local — always offline",
    echoPositive: false,
    feature: "Offline Processing",
  },
  {
    competitor: "Nuance proprietary model (30+ years)",
    echo: "Multilingual OpenAI Whisper",
    echoPositive: true,
    feature: "Speech Model",
  },
  {
    competitor: "Incompatible — discontinued on macOS",
    echo: "Fully supported",
    echoPositive: true,
    feature: "Apple Silicon (M1/M2/M3)",
  },
  {
    competitor: "Yes — deep OS integration",
    echo: "Yes — push-to-talk, pastes anywhere",
    echoPositive: false,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Full computer control by voice",
    echo: "Dictation only",
    echoPositive: false,
    feature: "OS-Level Voice Control",
  },
  {
    competitor: "Specialized domain vocabulary",
    echo: "General + LLM post-processing",
    echoPositive: false,
    feature: "Legal / Medical Vocabulary",
  },
  {
    competitor: "Adapts to your voice over time",
    echo: "Whisper handles diverse accents well",
    echoPositive: false,
    feature: "Accent Adaptation",
  },
  {
    competitor: "Limited language selection",
    echo: "Yes — Whisper supports 100",
    echoPositive: true,
    feature: "100 Languages",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Dragon is 30+ years old and uses a proprietary acoustic model. Echo uses OpenAI Whisper — a transformer trained on 680,000 hours of audio from the internet. On most general dictation tasks, Whisper's accuracy matches or exceeds Dragon at zero cost.",
    title: "Modern AI vs. Legacy Software",
  },
  {
    description:
      "Dragon dropped macOS support in 2018 and is incompatible with Apple Silicon entirely. If you use a Mac — especially any M1, M2, or M3 machine — Dragon is simply not an option. Echo runs natively on all platforms.",
    title: "Works on macOS and Linux",
  },
  {
    description:
      "Dragon Professional costs $699. Dragon Legal costs $799. Echo costs nothing, has no activation, no subscription, and no license key. The savings alone could buy a year of cloud storage, a new keyboard, or simply stay in your pocket.",
    title: "$699 vs. Free",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why choose Echo over Dragon",
  competitor: "Dragon Dictate",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch?",
  highlights: [
    "Free Forever",
    "macOS + Linux",
    "Modern AI",
    "Open Source",
    "No Activation",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Dragon Dictate costs $699, only works on Windows, and hasn't supported
      macOS since 2018. Echo is free, runs on macOS, Windows, and Linux, and
      uses OpenAI Whisper — modern AI that matches or exceeds Dragon's accuracy
      for everyday dictation.
    </p>
  ),
  muted: "to Dragon NaturallySpeaking",
  rows,
  title: "The free, modern alternative",
};

function DragonPage() {
  return <ComparePage content={content} />;
}
