import { echoFacts } from "@/features/compare/echo-facts";
import type { Comparison } from "@/features/compare/types";

const macWhisper: Comparison = {
  badges: ["Live dictation", "Windows and Linux", "Free"],
  cards: [
    {
      description:
        "MacWhisper is great at turning existing audio files into text. Echo is built the other way round: press a shortcut, speak, and it types into the app in front of you.",
      title: "Built for dictation",
    },
    {
      description:
        "MacWhisper runs only on macOS and costs up to $79.99 for Pro. Echo is free and runs on macOS, Windows and Linux.",
      title: "Every platform, free",
    },
    {
      description:
        "MacWhisper is closed source. Echo is MIT-licensed: you can read how your audio is handled, contribute or fork the project.",
      title: "Open source",
    },
  ],
  cardsTitle: "Why Echo for daily voice dictation",
  competitor: "MacWhisper",
  ctaTitle: "Ready to switch?",
  description:
    "MacWhisper transcribes files on a Mac. Echo types for you in any app, transcribes meetings with speaker labels, and runs on macOS, Windows and Linux. Free and open source.",
  highlights: [
    "Free forever",
    "Live dictation",
    "Auto-paste",
    "Windows and Linux",
    "Open source",
  ],
  intro:
    "MacWhisper is excellent at transcribing audio and video files. If you want to speak and have it type into your email, editor or document, that’s a different tool. That’s Echo.",
  muted: "beyond file transcription",
  note: "To transcribe recordings, MacWhisper is excellent. To type with your voice and keep notes of your meetings, use Echo.",
  rows: [
    {
      competitor: "Free basic · $79.99 lifetime Pro · $8.99/mo",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
    },
    {
      competitor: "Transcribing audio and video files",
      echo: "Dictation into any app, plus meetings",
      echoPositive: false,
      feature: "Main job",
    },
    {
      competitor: "macOS only",
      echo: echoFacts.platforms,
      echoPositive: true,
      feature: "Platforms",
    },
    {
      competitor: "Closed source",
      echo: echoFacts.license,
      echoPositive: true,
      feature: "Open source",
    },
    {
      competitor: "Not required",
      echo: echoFacts.account,
      echoPositive: false,
      feature: "Account",
    },
    {
      competitor: "No global dictation shortcut",
      echo: echoFacts.dictation,
      echoPositive: true,
      feature: "Dictation into any app",
    },
    {
      competitor: "Manual recording",
      echo: echoFacts.silence,
      echoPositive: false,
      feature: "Silence trimming",
    },
    {
      competitor: "Not available",
      echo: echoFacts.cleanup,
      echoPositive: true,
      feature: "Cleanup",
    },
    {
      competitor: "Yes, in batches",
      echo: echoFacts.fileTranscription,
      echoPositive: false,
      feature: "File transcription",
    },
    {
      competitor: "SRT, VTT, DOCX, PDF",
      echo: echoFacts.exports,
      echoPositive: false,
      feature: "Export formats",
    },
    {
      competitor: "Yes (Pro)",
      echo: `${echoFacts.speakers}, in meetings`,
      echoPositive: false,
      feature: "Speaker labels",
    },
    {
      competitor: "Whisper’s languages",
      echo: echoFacts.languages,
      echoPositive: false,
      feature: "Languages",
    },
  ],
  slug: "macwhisper",
  summary:
    "MacWhisper transcribes existing audio files on macOS. Echo types for you in real time on macOS, Windows and Linux.",
  title: "Real-time dictation",
};

const appleDictation: Comparison = {
  badges: ["Every platform", "Whisper", "Open source"],
  cards: [
    {
      description:
        "Echo runs OpenAI Whisper, a transformer trained on 680,000 hours of audio, and lets you pick Small, Medium or Large for speed or accuracy.",
      title: "Your choice of model",
    },
    {
      description:
        "Apple Dictation is part of macOS. Echo runs on macOS, Windows and Linux, so your workflow comes with you if you switch.",
      title: "Every platform",
    },
    {
      description:
        "Apple Dictation works live while you type. Echo also transcribes audio and video files and whole meetings, and can clean up the text with a local language model.",
      title: "Files, meetings and cleanup",
    },
  ],
  cardsTitle: "Why switch from Apple Dictation",
  competitor: "Apple Dictation",
  ctaText:
    "Whisper accuracy, every platform, files and meetings. Still on your computer and free.",
  ctaTitle: "Ready to move beyond Apple Dictation?",
  description:
    "Echo adds Whisper models, file and meeting transcription, local cleanup and open source to dictation. Free on macOS, Windows and Linux.",
  highlights: [
    "Model choice",
    "Every platform",
    "Files and meetings",
    "Open source",
    "Clean up",
  ],
  intro:
    "Apple Dictation is handy on a Mac, but it stays inside Apple’s platforms, offers no model choice and can’t transcribe files or meetings. Echo brings Whisper, every platform and open source, with no Apple ID.",
  muted: "with more control",
  rows: [
    {
      competitor: "Free, built into macOS",
      echo: echoFacts.price,
      echoPositive: false,
      feature: "Price",
    },
    {
      competitor: "Apple platforms only",
      echo: echoFacts.platforms,
      echoPositive: true,
      feature: "Platforms",
    },
    {
      competitor: "Apple’s own models, no choice",
      echo: echoFacts.speechModels,
      echoPositive: true,
      feature: "Speech model",
    },
    {
      competitor: "On device for some languages, Apple’s servers for others",
      echo: echoFacts.processing,
      echoPositive: true,
      feature: "Where your audio goes",
    },
    {
      competitor: "Closed source",
      echo: echoFacts.license,
      echoPositive: true,
      feature: "Open source",
    },
    {
      competitor: "Live dictation only",
      echo: echoFacts.fileTranscription,
      echoPositive: true,
      feature: "File transcription",
    },
    {
      competitor: "Not available",
      echo: echoFacts.meetings,
      echoPositive: true,
      feature: "Meeting transcription",
    },
    {
      competitor: "Not available",
      echo: echoFacts.cleanup,
      echoPositive: true,
      feature: "Cleanup",
    },
    {
      competitor: "Languages Apple supports",
      echo: echoFacts.languages,
      echoPositive: true,
      feature: "Languages",
    },
    {
      competitor: "System shortcut",
      echo: "Your own shortcut, types into any app",
      echoPositive: false,
      feature: "Shortcut",
    },
  ],
  slug: "apple-dictation",
  summary:
    "Apple Dictation is built into macOS. Echo brings Whisper models, files and meetings to every platform, with no Apple ID.",
  title: "Open-source dictation",
};

export const platformComparisons = [macWhisper, appleDictation] as const;
