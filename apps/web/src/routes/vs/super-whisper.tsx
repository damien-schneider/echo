import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/super-whisper")({
  component: SuperWhisperPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs Super Whisper — Free Open-Source Alternative",
      },
      {
        content:
          "Echo is a free, open-source alternative to Super Whisper. Works on macOS, Windows, and Linux — no $249 lifetime fee, no account, 100% offline.",
        name: "description",
      },
      {
        content: "Echo vs Super Whisper — Free Open-Source Alternative",
        property: "og:title",
      },
      {
        content:
          "Echo is a free, open-source alternative to Super Whisper. Works on macOS, Windows, and Linux — no $249 lifetime fee, no account, 100% offline.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "$8.49/mo · $84.99/yr · $249.99 lifetime",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "macOS only",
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
    competitor: "License required",
    echo: "Never",
    echoPositive: true,
    feature: "Account Required",
  },
  {
    competitor: "Yes (local Whisper models)",
    echo: "100% local — always offline",
    echoPositive: false,
    feature: "Offline Processing",
  },
  {
    competitor: "Yes — global shortcuts",
    echo: "Push-to-talk, pastes anywhere",
    echoPositive: false,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Yes — included",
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
    competitor: "Yes",
    echo: "Not yet",
    echoPositive: false,
    feature: "Speaker Diarization",
  },
  {
    competitor: "Yes — dedicated mode system",
    echo: "Via LLM prompts",
    echoPositive: false,
    feature: "Custom Modes (coding/email)",
  },
  {
    competitor: "Yes",
    echo: "Not available",
    echoPositive: false,
    feature: "Recording History Search",
  },
  {
    competitor: "Yes",
    echo: "Not available",
    echoPositive: false,
    feature: "iOS Companion App",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Super Whisper costs $249.99 for lifetime access — for software that runs locally on hardware you already own. Echo does the same core job for free, forever, under an MIT license anyone can audit.",
    title: "Free Is Not a Compromise",
  },
  {
    description:
      "Super Whisper is macOS-exclusive. Echo runs natively on macOS, Windows, and Linux. Switch machines, switch OS, or share a workflow with colleagues on different platforms — Echo travels with you.",
    title: "Windows and Linux Support",
  },
  {
    description:
      "Super Whisper is proprietary. Echo is MIT-licensed: every line of code is public, auditable, and forkable. No black boxes, no vendor lock-in, no risk of the app going away.",
    title: "Fully Open Source",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why choose Echo over Super Whisper",
  competitor: "Super Whisper",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch?",
  highlights: [
    "Free Forever",
    "100% Offline",
    "Open Source",
    "Windows + Linux",
    "No Account",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Super Whisper is a polished macOS dictation app — but it costs $249.99 for
      lifetime access, runs only on macOS, and is closed source. Echo is free
      forever, works on macOS, Windows, and Linux, and is fully open source
      under the MIT license.
    </p>
  ),
  muted: "for every platform",
  note: "Echo is free forever. Super Whisper costs $249.99 for lifetime access — for a tool you run locally on your own hardware.",
  rows,
  title: "The free Super Whisper alternative",
};

function SuperWhisperPage() {
  return <ComparePage content={content} />;
}
