import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/voiceink")({
  component: VoiceInkPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs VoiceInk — Free Cross-Platform Alternative",
      },
      {
        content:
          "VoiceInk costs $25–$49 and is macOS-only. Echo is free, works on macOS, Windows, and Linux, and uses the MIT license — not GPL. 100% offline, no account required.",
        name: "description",
      },
      {
        content: "Echo vs VoiceInk — Free Cross-Platform Alternative",
        property: "og:title",
      },
      {
        content:
          "VoiceInk costs $25–$49 and is macOS-only. Echo is free, works on macOS, Windows, and Linux, and uses the MIT license — not GPL. 100% offline, no account required.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "$25 Solo · $39 Personal (2 devices) · $49 Extended",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "macOS 14 (Sonoma) only",
    echo: "macOS, Windows, Linux",
    echoPositive: true,
    feature: "Platforms",
  },
  {
    competitor: "GPL v3.0 (source available, binary paid)",
    echo: "MIT License",
    echoPositive: true,
    feature: "Open Source",
  },
  {
    competitor: "License purchase required",
    echo: "Never",
    echoPositive: true,
    feature: "Account Required",
  },
  {
    competitor: "Yes — local Whisper models",
    echo: "100% local — always offline",
    echoPositive: false,
    feature: "Offline Processing",
  },
  {
    competitor: "Yes — global shortcut auto-paste",
    echo: "Yes — push-to-talk, pastes anywhere",
    echoPositive: false,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Yes — Power Mode with per-app prompts",
    echo: "Optional AI refinement",
    echoPositive: false,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "Yes — 100 languages",
    echo: "Yes — Whisper supports 100",
    echoPositive: false,
    feature: "100 Languages",
  },
  {
    competitor: "Reads on-screen content for context",
    echo: "Not available",
    echoPositive: false,
    feature: "Context Awareness",
  },
  {
    competitor: "Power Mode detects app/URL",
    echo: "Not available",
    echoPositive: false,
    feature: "Per-App Configurations",
  },
  {
    competitor: "Yes — expand abbreviations by voice",
    echo: "Not available",
    echoPositive: false,
    feature: "Smart Replace Shortcuts",
  },
  {
    competitor: "macOS 14 Sonoma minimum",
    echo: "Broad macOS compatibility",
    echoPositive: true,
    feature: "macOS Version Required",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "VoiceInk publishes its source code under GPL, but you must pay $25–$49 for the binary. Echo is MIT-licensed and completely free — download, compile, or contribute without any payment or license key.",
    title: "Free vs. Paid Binary",
  },
  {
    description:
      "VoiceInk requires macOS 14 Sonoma — ruling out all Windows and Linux users, and any Mac running an older OS. Echo runs natively on macOS, Windows, and Linux with broad version support.",
    title: "Windows and Linux Support",
  },
  {
    description:
      "VoiceInk uses GPL v3.0, which imposes copyleft requirements on derivative works. Echo uses the MIT license — the most permissive open-source license, with no restrictions on how you use, modify, or build on it.",
    title: "MIT vs. GPL License",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why choose Echo over VoiceInk",
  competitor: "VoiceInk",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch?",
  highlights: [
    "Free Forever",
    "Windows + Linux",
    "MIT License",
    "No License Key",
    "Broad macOS Support",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      VoiceInk is an impressive offline dictation tool — but it costs up to $49,
      requires macOS 14 Sonoma, and uses a GPL license that restricts how you
      can build on it. Echo is completely free, works on macOS, Windows, and
      Linux, and is MIT-licensed with no restrictions whatsoever.
    </p>
  ),
  muted: "no license required",
  rows,
  title: "Truly free, truly cross-platform",
};

function VoiceInkPage() {
  return <ComparePage content={content} />;
}
