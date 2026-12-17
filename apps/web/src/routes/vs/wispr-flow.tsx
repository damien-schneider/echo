import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/wispr-flow")({
  component: WisprFlowPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs Wispr Flow — Private Offline Alternative to Wispr Flow",
      },
      {
        content:
          "Wispr Flow sends your audio to the cloud. Echo is a 100% offline, free, open-source alternative — your voice never leaves your device. No account required.",
        name: "description",
      },
      {
        content:
          "Echo vs Wispr Flow — Private Offline Alternative to Wispr Flow",
        property: "og:title",
      },
      {
        content:
          "Wispr Flow sends your audio to the cloud. Echo is a 100% offline, free, open-source alternative — your voice never leaves your device. No account required.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Free (2,000 words/week) · $15/mo · $144/yr",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "Cloud-based — audio sent to Wispr servers",
    echo: "100% local — nothing leaves your device",
    echoPositive: true,
    feature: "Audio Processing",
  },
  {
    competitor: "Proprietary closed source",
    echo: "MIT License — fully auditable",
    echoPositive: true,
    feature: "Open Source",
  },
  {
    competitor: "Mandatory signup",
    echo: "Never",
    echoPositive: true,
    feature: "Account Required",
  },
  {
    competitor: "macOS, Windows, iOS, Android",
    echo: "macOS, Windows, Linux",
    echoPositive: false,
    feature: "Platforms",
  },
  {
    competitor: "Yes — global shortcut auto-paste",
    echo: "Push-to-talk, pastes anywhere",
    echoPositive: false,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "AI smart cleanup (removes um/uh)",
    echo: "Optional AI refinement",
    echoPositive: false,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "Yes",
    echo: "Yes — Whisper supports 100",
    echoPositive: false,
    feature: "100 Languages",
  },
  {
    competitor: "2,000 words/week limit on free plan",
    echo: "Unlimited — no caps ever",
    echoPositive: true,
    feature: "Free Tier Limits",
  },
  {
    competitor: "Audio processed on Wispr servers",
    echo: "Your audio never touches a server",
    echoPositive: true,
    feature: "Data Sovereignty",
  },
  {
    competitor: "iOS and Android apps available",
    echo: "Desktop only",
    echoPositive: false,
    feature: "Mobile Apps",
  },
  {
    competitor: "Yes — edit text by voice commands",
    echo: "Not available",
    echoPositive: false,
    feature: "Command Mode (edit by voice)",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Wispr Flow has SOC 2 Type II certification, but that doesn't change a fundamental fact: your audio travels to their servers. Echo processes everything locally using Whisper. What you say never leaves your machine — not even encrypted.",
    title: "True Privacy — Zero Compromise",
  },
  {
    description:
      "Wispr Flow's free tier caps you at 2,000 words per week. Echo has no limits of any kind. Use it all day, every day, forever — without paying $15/month or worrying about word counts.",
    title: "No Subscription, No Limits",
  },
  {
    description:
      "Wispr Flow raised $81M and is valued at $700M — meaning their business model depends on your data flowing through their infrastructure. Echo is MIT-licensed: the code is public and you can verify exactly how your audio is handled.",
    title: "Fully Open Source",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why choose Echo for private dictation",
  competitor: "Wispr Flow",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch to truly private dictation?",
  highlights: [
    "100% Offline",
    "Free Forever",
    "Open Source",
    "No Account",
    "No Word Limits",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Wispr Flow's AI cleanup is impressive — but it requires your audio to
      travel to their servers every single time you speak. Echo runs entirely on
      your device using multilingual Whisper models. Free, open source, and
      truly private — your voice never leaves your machine.
    </p>
  ),
  muted: "without the cloud",
  rows,
  title: "Private offline dictation",
};

function WisprFlowPage() {
  return <ComparePage content={content} />;
}
