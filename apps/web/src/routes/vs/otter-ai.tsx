import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/otter-ai")({
  component: OtterAiPage,
  head: () => ({
    meta: [
      {
        title:
          "Echo vs Otter.ai — Private Offline Dictation vs Meeting Transcription",
      },
      {
        content:
          "Otter.ai records meetings in the cloud. Echo transcribes your voice locally in real time with no account, no subscription, and no audio ever leaving your device.",
        name: "description",
      },
      {
        content:
          "Echo vs Otter.ai — Private Offline Dictation vs Meeting Transcription",
        property: "og:title",
      },
      {
        content:
          "Otter.ai records meetings in the cloud. Echo transcribes your voice locally in real time with no account, no subscription, and no audio ever leaving your device.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Meeting transcription — joins Zoom/Teams/Meet calls",
    echo: "Real-time voice dictation — speak, it types in any app",
    echoPositive: false,
    feature: "Primary Use Case",
  },
  {
    competitor: "Free (300 min/month) · Pro $16.99/mo · Business $30/mo",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "Cloud-based — audio sent to Otter servers",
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
    competitor: "Web, iOS, Android (no desktop app)",
    echo: "macOS, Windows, Linux desktop apps",
    echoPositive: true,
    feature: "Platforms",
  },
  {
    competitor: "No — meeting recording focus only",
    echo: "Yes — push-to-talk, pastes into any app",
    echoPositive: true,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Proprietary cloud model",
    echo: "Whisper Small, Medium, or Large (local)",
    echoPositive: true,
    feature: "Speech Model",
  },
  {
    competitor: "300 minutes/month, English/French/Spanish only",
    echo: "Unlimited — no caps ever",
    echoPositive: true,
    feature: "Free Tier Limits",
  },
  {
    competitor: "Yes — AI-generated summaries",
    echo: "Not yet (on roadmap)",
    echoPositive: false,
    feature: "Meeting Summaries / Action Items",
  },
  {
    competitor: "Yes — bot joins calls automatically",
    echo: "Not available",
    echoPositive: false,
    feature: "Zoom / Teams / Meet Integration",
  },
  {
    competitor: "Yes — identifies different speakers",
    echo: "Not yet",
    echoPositive: false,
    feature: "Multi-Speaker Diarization",
  },
  {
    competitor: "Audio stored on Otter servers",
    echo: "Nothing leaves your device",
    echoPositive: true,
    feature: "Data Retention",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "Otter.ai is a meeting transcription tool — it joins your Zoom calls and generates summaries. Echo is a real-time dictation tool — you press a shortcut, speak, and it types in your email, document, or code editor. Most people searching for an 'Otter alternative' actually want the latter.",
    title: "Different Tools for Different Jobs",
  },
  {
    description:
      "Every word you speak stays on your machine. Echo processes audio entirely offline using local Whisper models — no audio ever touches a server. Otter.ai sends your voice to their cloud every time you record, regardless of SOC 2 certification.",
    title: "Completely Private",
  },
  {
    description:
      "Otter's free plan caps you at 300 minutes per month and limits you to three languages. Echo has no limits of any kind — use it all day, every day, for as long as you want, in any of 100 languages.",
    title: "Free Forever, No Limits",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why Echo for privacy-conscious users",
  competitor: "Otter.ai",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to ditch the cloud?",
  highlights: [
    "100% Offline",
    "Free Forever",
    "Real-Time Dictation",
    "No Account",
    "Open Source",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      Otter.ai and Echo solve different problems. Otter.ai joins your Zoom calls
      and records meetings. Echo lets you speak and have it type in any app —
      email, documents, code editors — all processed locally on your device with
      no account and no subscription.
    </p>
  ),
  muted: "not cloud meeting transcription",
  note: "If you need to transcribe meetings, Otter.ai works well — but your audio goes to their cloud. Echo is building meeting transcription support in a future release, so you'll soon be able to keep your meetings private too.",
  rows,
  title: "Private offline dictation",
};

function OtterAiPage() {
  return <ComparePage content={content} />;
}
