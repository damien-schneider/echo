import { whisperLanguageCount } from "@/data/models";
import { echoFacts } from "@/features/compare/echo-facts";
import type { Comparison } from "@/features/compare/types";

const wisprFlow: Comparison = {
  badges: ["On your computer", "Free vs $15/mo", "No account"],
  cards: [
    {
      description:
        "Wispr Flow holds SOC 2 Type II, but your audio still travels to its servers. Echo runs Whisper on your computer, so what you say never leaves it, not even encrypted.",
      title: "Private by design",
    },
    {
      description:
        "Wispr Flow’s free plan stops at 2,000 words a week. Echo has no plan and no cap: use it all day without paying $15 a month.",
      title: "No subscription, no limits",
    },
    {
      description:
        "Echo is MIT-licensed. The code is public, so you can check exactly how your audio is handled, or change it.",
      title: "Open source",
    },
  ],
  cardsTitle: "Why choose Echo for private dictation",
  competitor: "Wispr Flow",
  ctaTitle: "Ready for dictation that stays on your computer?",
  description:
    "Wispr Flow sends your voice to its servers. Echo runs every model on your computer: free, open source, no account and no word limits.",
  highlights: [
    "On your computer",
    "Free forever",
    "Open source",
    "No account",
    "No word limits",
  ],
  intro:
    "Wispr Flow’s cleanup is good, but your audio travels to its servers every time you speak. Echo runs multilingual Whisper and a local language model on your computer. It’s free, open source and private.",
  muted: "without the cloud",
  rows: [
    {
      competitor: "Free (2,000 words a week) · $15/mo · $144/yr",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
    },
    {
      competitor: "Sent to Wispr’s servers",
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
      competitor: "Required",
      echo: echoFacts.account,
      echoPositive: true,
      feature: "Account",
    },
    {
      competitor: "macOS, Windows, iOS, Android",
      echo: echoFacts.platforms,
      echoPositive: false,
      feature: "Platforms",
    },
    {
      competitor: "Yes, with a global shortcut",
      echo: echoFacts.dictation,
      echoPositive: false,
      feature: "Dictation into any app",
    },
    {
      competitor: "Cleanup in the cloud (removes um and uh)",
      echo: echoFacts.cleanup,
      echoPositive: false,
      feature: "Cleanup",
    },
    {
      competitor: "Multilingual",
      echo: echoFacts.languages,
      echoPositive: false,
      feature: "Languages",
    },
    {
      competitor: "2,000 words a week on the free plan",
      echo: "No limits",
      echoPositive: true,
      feature: "Limits",
    },
    {
      competitor: "Yes, iOS and Android",
      echo: "Desktop only",
      echoPositive: false,
      feature: "Mobile apps",
    },
    {
      competitor: "Command Mode edits text by voice",
      echo: "Polish rewrites selected text",
      echoPositive: false,
      feature: "Editing by voice",
    },
  ],
  slug: "wispr-flow",
  summary:
    "Wispr Flow sends every word you say to its servers. Echo does the same job on your computer, with no account and no word limits.",
  title: "Private dictation",
};

const otterAi: Comparison = {
  badges: ["Meetings on your computer", "Free vs $16.99/mo", "No account"],
  cards: [
    {
      description:
        "Otter joins your calls as a bot and records them in its cloud. Echo listens to your microphone and the call audio on your computer, labels who said what and writes the notes there too.",
      title: "Meetings without a bot",
    },
    {
      description:
        "Echo also types for you. Press ⌥ Space on a Mac or Ctrl Space on Windows and Linux, speak, and the words land in any app.",
      title: "Dictation too",
    },
    {
      description: `Otter’s free plan stops at 300 minutes a month. Echo has no plan and no cap, in any of Whisper’s ${whisperLanguageCount} languages.`,
      title: "Free, with no limits",
    },
  ],
  cardsTitle: "Why Echo for private meetings",
  competitor: "Otter.ai",
  ctaTitle: "Keep your meetings on your computer",
  description:
    "Otter.ai records meetings in the cloud. Echo transcribes meetings and dictation on your computer, with speaker labels and summaries. Free, open source, no account.",
  highlights: [
    "On your computer",
    "No bot in your calls",
    "Dictation into any app",
    "Free forever",
    "Open source",
  ],
  intro:
    "Otter.ai records your meetings in its cloud. Echo transcribes them on your computer, labels the speakers and writes the notes, and types into any app when you dictate. No account, no subscription, and no audio leaves your computer.",
  muted: "without the cloud",
  rows: [
    {
      competitor: "Meeting notes, with a bot that joins your calls",
      echo: "Dictation into any app, plus meeting transcripts",
      echoPositive: false,
      feature: "Main job",
    },
    {
      competitor: "Free (300 min a month) · Pro $16.99/mo · Business $30/mo",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
    },
    {
      competitor: "Sent to Otter’s servers and stored there",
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
      competitor: "Required",
      echo: echoFacts.account,
      echoPositive: true,
      feature: "Account",
    },
    {
      competitor: "Web, iOS, Android",
      echo: "macOS, Windows and Linux desktop apps",
      echoPositive: true,
      feature: "Platforms",
    },
    {
      competitor: "Yes, in the cloud",
      echo: echoFacts.meetings,
      echoPositive: true,
      feature: "Meeting transcription",
    },
    {
      competitor: "Yes",
      echo: echoFacts.speakers,
      echoPositive: false,
      feature: "Speaker labels",
    },
    {
      competitor: "Yes, written in the cloud",
      echo: `${echoFacts.summaries}, written on your computer`,
      echoPositive: false,
      feature: "Meeting summaries",
    },
    {
      competitor: "A bot joins Zoom, Teams and Meet",
      echo: "No bot. Echo records the call audio from any app",
      echoPositive: false,
      feature: "Joining calls",
    },
    {
      competitor: "No",
      echo: echoFacts.dictation,
      echoPositive: true,
      feature: "Dictation into any app",
    },
    {
      competitor: "300 minutes a month on the free plan",
      echo: "No limits",
      echoPositive: true,
      feature: "Limits",
    },
  ],
  slug: "otter-ai",
  summary:
    "Otter.ai records meetings in its cloud. Echo transcribes meetings on your computer, labels the speakers and writes the notes, and types wherever you dictate.",
  title: "Private meeting notes",
};

export const cloudComparisons = [wisprFlow, otterAi] as const;
