import { createFileRoute } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import type {
  ComparePageContent,
  ComparisonRow,
  WinCard,
} from "@/features/compare/types";

export const Route = createFileRoute("/vs/macwhisper")({
  component: MacWhisperPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs MacWhisper — Free Whisper App with Live Dictation",
      },
      {
        content:
          "MacWhisper transcribes files. Echo types for you in real time — global shortcut, auto-paste into any app, Windows and Linux support. Free forever, open source.",
        name: "description",
      },
      {
        content: "Echo vs MacWhisper — Free Whisper App with Live Dictation",
        property: "og:title",
      },
      {
        content:
          "MacWhisper transcribes files. Echo types for you in real time — global shortcut, auto-paste into any app, Windows and Linux support. Free forever, open source.",
        property: "og:description",
      },
    ],
  }),
});

const rows = [
  {
    competitor: "Free basic · $79.99 lifetime Pro · $8.99/mo",
    echo: "Free forever",
    echoPositive: true,
    feature: "Price",
  },
  {
    competitor: "File transcription (existing audio/video files)",
    echo: "Real-time voice dictation (speak → types for you)",
    echoPositive: false,
    feature: "Primary Use Case",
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
    competitor: "Not required",
    echo: "Never",
    echoPositive: false,
    feature: "Account Required",
  },
  {
    competitor: "No global dictation shortcut",
    echo: "Yes — speak, it types in any app",
    echoPositive: true,
    feature: "Global Shortcut / Auto-Paste",
  },
  {
    competitor: "Manual recording",
    echo: "Yes — auto-detects speech start/stop",
    echoPositive: true,
    feature: "Voice Activity Detection",
  },
  {
    competitor: "Not available",
    echo: "Optional AI refinement",
    echoPositive: true,
    feature: "LLM Post-Processing",
  },
  {
    competitor: "Yes — batch file processing",
    echo: "Supported",
    echoPositive: false,
    feature: "File Transcription",
  },
  {
    competitor: "Yes — SRT, VTT, docx, PDF",
    echo: "Not available",
    echoPositive: false,
    feature: "Export Formats (SRT/VTT/docx)",
  },
  {
    competitor: "Yes (Pro)",
    echo: "Not yet",
    echoPositive: false,
    feature: "Speaker Diarization",
  },
  {
    competitor: "Yes — 100 languages",
    echo: "Yes — Whisper supports 100",
    echoPositive: false,
    feature: "100 Languages",
  },
] as const satisfies readonly ComparisonRow[];

const cards = [
  {
    description:
      "MacWhisper excels at converting existing audio files into text. Echo is built for the opposite workflow: you press a shortcut, speak, and it types directly into whatever app is in front of you — email, code editor, document, chat.",
    title: "Built for Dictation, Not Transcription",
  },
  {
    description:
      "MacWhisper is macOS-only and costs up to $79.99 for Pro. Echo is free forever and runs on macOS, Windows, and Linux. If you use more than one operating system, Echo is the only choice.",
    title: "Cross-Platform and Free",
  },
  {
    description:
      "MacWhisper is closed source. Echo is MIT-licensed — every line of code is publicly auditable. You can see exactly how your audio is handled, contribute improvements, or fork the project entirely.",
    title: "Open Source Transparency",
  },
] as const satisfies readonly WinCard[];

const content: ComparePageContent = {
  cards,
  cardsTitle: "Why Echo for daily voice dictation",
  competitor: "MacWhisper",
  ctaText: "No account. No cloud. Free forever.",
  ctaTitle: "Ready to switch?",
  highlights: [
    "Free Forever",
    "Live Dictation",
    "Auto-Paste",
    "Windows + Linux",
    "Open Source",
  ],
  highlightsLabel: "Echo wins on:",
  intro: (
    <p>
      MacWhisper is excellent at transcribing audio and video files — 4.7 stars
      and 1,500+ App Store reviews prove it. But if you want to speak and have
      it type in your email, code editor, or document, that's a different tool.
      That's Echo.
    </p>
  ),
  muted: "not just file transcription",
  note: "If you need to transcribe recordings, MacWhisper is excellent. If you want to type with your voice in real time, use Echo.",
  rows,
  title: "Real-time dictation",
};

function MacWhisperPage() {
  return <ComparePage content={content} />;
}
