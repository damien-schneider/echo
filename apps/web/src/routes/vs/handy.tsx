import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/handy")({
  component: HandyPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs Handy — More Features, Same Privacy-First Philosophy",
      },
      {
        content:
          "Echo is built on top of Handy. Both are free, MIT-licensed, and 100% offline. Echo adds LLM tool-calling, redesigned UI, and polished onboarding on the same foundation.",
        name: "description",
      },
      {
        content: "Echo vs Handy — More Features, Same Privacy-First Philosophy",
        property: "og:title",
      },
      {
        content:
          "Echo is built on top of Handy. Both are free, MIT-licensed, and 100% offline. Echo adds LLM tool-calling, redesigned UI, and polished onboarding on the same foundation.",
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
    competitor: "MIT License (github.com/cjpais/Handy)",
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
    competitor: "100% local — always offline",
    echo: "100% local — always offline",
    echoPositive: false,
    feature: "Offline Processing",
  },
  {
    competitor: "Never",
    echo: "Never",
    echoPositive: false,
    feature: "Account Required",
  },
  {
    competitor: "Yes — push-to-talk, pastes anywhere",
    echo: "Yes — push-to-talk, pastes anywhere",
    echoPositive: false,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Yes",
    echo: "Yes",
    echoPositive: false,
    feature: "Voice Activity Detection",
  },
  {
    competitor: "Basic LLM support",
    echo: "Yes — extended AI capabilities",
    echoPositive: true,
    feature: "LLM Tool-Calling",
  },
  {
    competitor: "Minimal original design",
    echo: "Redesigned with motion animations",
    echoPositive: true,
    feature: "UI Design",
  },
  {
    competitor: "Basic",
    echo: "Polished in-app update flow",
    echoPositive: true,
    feature: "Update Checker",
  },
  {
    competitor: "Basic model selection",
    echo: "Enhanced model management UI",
    echoPositive: true,
    feature: "Model Management",
  },
  {
    competitor: "Minimal onboarding",
    echo: "Guided setup experience",
    echoPositive: true,
    feature: "Onboarding",
  },
  {
    competitor: "Yes",
    echo: "Not available",
    echoPositive: false,
    feature: "CLI Support",
  },
  {
    competitor: "Whisper + Parakeet + Breeze + SenseVoice",
    echo: "Three multilingual Whisper sizes",
    echoPositive: false,
    feature: "ASR Models",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Echo would not exist without Handy. cjpais created the original architecture — Tauri-based, privacy-first, cross-platform dictation with global shortcuts and auto-paste. Echo extends that foundation rather than replacing it.",
    title: "Built on the Same Foundation",
  },
  {
    description:
      "Echo adds LLM tool-calling support, a redesigned interface with motion animations, polished onboarding, and improved model management UI. If you want more on top of what Handy provides, Echo is the extended version.",
    title: "Extended Feature Set",
  },
  {
    description:
      "Both apps share the same core values: 100% offline, MIT-licensed, no account, no cloud. Echo simply adds more interface polish and features for users who want a more complete experience.",
    title: "Same Privacy, More Polish",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Echo and Handy: the relationship",
  competitor: "Handy",
  ctaCredit: (
    <>
      {" "}
      · Built on{" "}
      <a
        className="underline decoration-edge-strong underline-offset-4 hover:text-fg-1"
        href="https://github.com/cjpais/Handy"
        rel="noopener noreferrer"
        target="_blank"
      >
        Handy
      </a>
    </>
  ),
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Want the extended feature set?",
  highlights: [
    "LLM Tool-Calling",
    "Animated UI",
    "Polished Onboarding",
    "Update Checker",
    "Model Management UI",
  ],
  highlightsLabel: "Echo adds:",
  intro: (
    <p>
      This comparison is special. Echo is built on top of Handy, created by{" "}
      <a
        className="font-medium text-fg-1 underline decoration-edge-strong underline-offset-4 hover:decoration-fg-1"
        href="https://handy.computer"
        rel="noopener noreferrer"
        target="_blank"
      >
        cjpais
      </a>
      . Both are free, MIT-licensed, cross-platform, and 100% offline. Echo adds
      LLM tool-calling, a redesigned UI, and more polish on top of Handy's
      excellent foundation.
    </p>
  ),
  muted: "built on the same foundation",
  note: "Echo would not exist without Handy. If you prefer the minimal original, Handy is excellent. If you want the extended feature set, try Echo.",
  rows,
  title: "Echo extends Handy",
};

function HandyPage() {
  return <ComparePage content={content} />;
}
