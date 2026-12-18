import { TextLink } from "@/components/ui/typography";
import { echoFacts } from "@/features/compare/echo-facts";
import type { Comparison } from "@/features/compare/types";

const handyRepoUrl = "https://github.com/cjpais/Handy";

const handy: Comparison = {
  badges: ["Built on Handy", "Meetings", "Polish and Chat"],
  cards: [
    {
      description:
        "Echo wouldn’t exist without Handy. cjpais built the original: cross-platform dictation on Tauri with global shortcuts and auto-paste, all on your computer. Echo extends that foundation rather than replacing it.",
      title: "Built on the same foundation",
    },
    {
      description:
        "Echo adds meeting transcripts with speaker labels and summaries, Polish and Chat on selected text, voice commands, and a redesigned app with a recording island.",
      title: "What Echo adds",
    },
    {
      description:
        "Both apps are MIT-licensed, need no account and keep your voice on your computer. Echo adds more features for people who want them.",
      title: "Same privacy, more features",
    },
  ],
  cardsTitle: "Echo and Handy",
  competitor: "Handy",
  ctaCredit: (
    <>
      {" "}
      · Built on <TextLink href={handyRepoUrl}>Handy</TextLink>
    </>
  ),
  ctaTitle: "Want the extended feature set?",
  description:
    "Echo is built on Handy. Both are free, MIT-licensed and run on your computer. Echo adds meeting transcripts, speaker labels, Polish and Chat, and voice commands.",
  highlights: [
    "Meetings",
    "Speaker labels",
    "Polish and Chat",
    "Voice commands",
    "Redesigned app",
  ],
  highlightsLabel: "Echo adds:",
  intro: (
    <>
      This comparison is special: Echo is built on Handy, created by{" "}
      <TextLink href="https://handy.computer">cjpais</TextLink>. Both are free,
      MIT-licensed, cross-platform and run on your computer. Echo adds meetings,
      Polish and Chat, voice commands and a redesigned app on top of Handy’s
      foundation.
    </>
  ),
  muted: "built on the same foundation",
  note: "Echo wouldn’t exist without Handy. If you prefer the minimal original, Handy is excellent. If you want meetings and more, try Echo.",
  rows: [
    {
      competitor: "Free forever",
      echo: echoFacts.price,
      echoPositive: false,
      feature: "Price",
    },
    {
      competitor: "MIT license",
      echo: "MIT license",
      echoPositive: false,
      feature: "License",
    },
    {
      competitor: "macOS, Windows, Linux",
      echo: echoFacts.platforms,
      echoPositive: false,
      feature: "Platforms",
    },
    {
      competitor: "On your computer",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Where your audio goes",
    },
    {
      competitor: "Never",
      echo: echoFacts.account,
      echoPositive: false,
      feature: "Account",
    },
    {
      competitor: "Yes, with a global shortcut",
      echo: echoFacts.dictation,
      echoPositive: false,
      feature: "Dictation into any app",
    },
    {
      competitor: "Yes",
      echo: "Yes",
      echoPositive: false,
      feature: "Silence trimming",
    },
    {
      competitor: "Not available",
      echo: echoFacts.meetings,
      echoPositive: true,
      feature: "Meeting transcription",
    },
    {
      competitor: "Not available",
      echo: echoFacts.speakers,
      echoPositive: true,
      feature: "Speaker labels",
    },
    {
      competitor: "Basic post-processing",
      echo: "Clean up, Polish, Chat and voice commands",
      echoPositive: true,
      feature: "Language model",
    },
    {
      competitor: "Minimal original design",
      echo: "Redesigned app and recording island",
      echoPositive: true,
      feature: "Design",
    },
    {
      competitor: "Basic model selection",
      echo: "A model for each job, downloaded in the app",
      echoPositive: true,
      feature: "Models",
    },
    {
      competitor: "Minimal",
      echo: "Guided setup",
      echoPositive: true,
      feature: "First run",
    },
    {
      competitor: "Yes",
      echo: "Not available",
      echoPositive: false,
      feature: "Command-line use",
    },
    {
      competitor: "Whisper, Parakeet, Breeze, SenseVoice",
      echo: `${echoFacts.speechModels}, plus Sortformer and Voxtral for meetings`,
      echoPositive: false,
      feature: "Speech models",
    },
  ],
  slug: "handy",
  summary:
    "Echo is built on Handy. Both are MIT-licensed, free and cross-platform. Echo adds meetings, speaker labels, Polish and Chat.",
  title: "Echo extends Handy",
};

const buzz: Comparison = {
  badges: ["Dictation into any app", "Clean up", "Meetings"],
  cards: [
    {
      description:
        "Buzz is excellent for transcribing files. Echo is built for a different flow: press a shortcut, speak, and the words land in your email, editor or chat.",
      title: "Made for daily dictation",
    },
    {
      description:
        "Echo’s global shortcut starts dictation and pastes the result into whatever app has focus. No copying, no switching windows.",
      title: "Types into any app",
    },
    {
      description:
        "Echo trims silence before transcribing, then a local language model can fix punctuation and drop filler words. Buzz leaves recording and cleanup to you.",
      title: "Clean up on your computer",
    },
  ],
  cardsTitle: "Why Echo for daily voice dictation",
  competitor: "Buzz",
  ctaTitle: "Ready to switch?",
  description:
    "Buzz is great for transcribing files. Echo adds dictation into any app, local cleanup and meeting transcripts. Both are free and open source.",
  highlights: [
    "Dictation into any app",
    "Silence trimming",
    "Clean up",
    "Meetings",
  ],
  intro:
    "Buzz is a capable open-source Whisper app for transcribing files, with many model backends and export formats. Echo is built for speaking into any app: a global shortcut, auto-paste and local cleanup, plus meeting transcripts.",
  muted: "for different jobs",
  note: "Buzz is great for transcribing files. Echo is built for speaking into any app and for meetings.",
  rows: [
    {
      competitor: "Free forever",
      echo: echoFacts.price,
      echoPositive: false,
      feature: "Price",
    },
    {
      competitor: "MIT license",
      echo: "MIT license",
      echoPositive: false,
      feature: "License",
    },
    {
      competitor: "macOS, Windows, Linux",
      echo: echoFacts.platforms,
      echoPositive: false,
      feature: "Platforms",
    },
    {
      competitor: "Never",
      echo: echoFacts.account,
      echoPositive: false,
      feature: "Account",
    },
    {
      competitor: "Limited, no global dictation",
      echo: echoFacts.dictation,
      echoPositive: true,
      feature: "Dictation into any app",
    },
    {
      competitor: "Manual recording",
      echo: echoFacts.silence,
      echoPositive: true,
      feature: "Silence trimming",
    },
    {
      competitor: "Not available",
      echo: echoFacts.cleanup,
      echoPositive: true,
      feature: "Cleanup",
    },
    {
      competitor: "On your computer, with several backends",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Where your audio goes",
    },
    {
      competitor:
        "Whisper, whisper.cpp, faster-whisper, Hugging Face, OpenAI API",
      echo: echoFacts.speechModels,
      echoPositive: false,
      feature: "Speech models",
    },
    {
      competitor: "1,000+ through Meta MMS models",
      echo: echoFacts.languages,
      echoPositive: false,
      feature: "Languages",
    },
    {
      competitor: "SRT, VTT, TXT and more",
      echo: echoFacts.exports,
      echoPositive: false,
      feature: "Export formats",
    },
    {
      competitor: "Yes",
      echo: "Not available",
      echoPositive: false,
      feature: "Batch files",
    },
  ],
  slug: "buzz",
  summary:
    "Buzz is excellent for file transcription. Echo is made for speaking into any app every day, and for meetings.",
  title: "Two open-source tools",
};

const whisperDesktop: Comparison = {
  badges: ["Global shortcuts", "Auto-paste", "Clean up"],
  cards: [
    {
      description:
        "Set a shortcut and dictate into any app: email, Slack, documents, code editors. Echo pastes the text as soon as you finish speaking.",
      title: "Global shortcuts and auto-paste",
    },
    {
      description:
        "Echo also records meetings: a live transcript of your mic and the call audio, speaker labels and summaries, all on your computer.",
      title: "Meetings too",
    },
    {
      description:
        "Whisper Desktop gives you raw output. Echo trims silence before transcribing, and a local language model can fix punctuation and drop filler words.",
      title: "Clean up on your computer",
    },
  ],
  cardsTitle: "Where Echo goes further",
  competitor: "Whisper Desktop",
  ctaText:
    "Echo turns Whisper into a daily dictation and meeting app. Free, open source, on your computer.",
  ctaTitle: "Ready to upgrade your Whisper app?",
  description:
    "Echo turns Whisper into a daily tool: global shortcuts, auto-paste, local cleanup and meeting transcripts. Free, open source and on your computer.",
  highlights: [
    "Global shortcuts",
    "Auto-paste",
    "Clean up",
    "Meetings",
    "Active development",
  ],
  intro:
    "Whisper Desktop gets the model right but stops short of daily use. Echo adds global shortcuts, auto-paste, local cleanup and meeting transcripts, so Whisper becomes something you reach for every day.",
  muted: "for daily dictation",
  rows: [
    {
      competitor: "Free",
      echo: echoFacts.price,
      echoPositive: false,
      feature: "Price",
    },
    {
      competitor: "None, use the window",
      echo: echoFacts.dictation,
      echoPositive: true,
      feature: "Global shortcuts",
    },
    {
      competitor: "Copy and paste yourself",
      echo: "Pastes into the app you’re in",
      echoPositive: true,
      feature: "Auto-paste",
    },
    {
      competitor: "Not available",
      echo: echoFacts.silence,
      echoPositive: true,
      feature: "Silence trimming",
    },
    {
      competitor: "Raw Whisper output",
      echo: echoFacts.cleanup,
      echoPositive: true,
      feature: "Cleanup",
    },
    {
      competitor: "Not available",
      echo: echoFacts.meetings,
      echoPositive: true,
      feature: "Meeting transcription",
    },
    {
      competitor: "On your computer",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Where your audio goes",
    },
    {
      competitor: "Open source (MIT)",
      echo: "MIT license",
      echoPositive: false,
      feature: "License",
    },
    {
      competitor: "macOS, Windows",
      echo: echoFacts.platforms,
      echoPositive: true,
      feature: "Platforms",
    },
    {
      competitor: "Whisper models, set up by hand",
      echo: `${echoFacts.speechModels}, downloaded in the app`,
      echoPositive: true,
      feature: "Models",
    },
    {
      competitor: "Less actively maintained",
      echo: "Regular updates",
      echoPositive: true,
      feature: "Maintenance",
    },
  ],
  slug: "whisper-desktop",
  summary:
    "Whisper Desktop is a basic window around Whisper. Echo adds what it takes to use it every day: shortcuts, auto-paste, cleanup and meetings.",
  title: "The Whisper app",
};

export const openSourceComparisons = [handy, buzz, whisperDesktop] as const;
