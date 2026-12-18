import { echoFacts } from "@/features/compare/echo-facts";
import type { Comparison } from "@/features/compare/types";

const superWhisper: Comparison = {
  badges: ["Free vs $249", "Windows and Linux", "Open source"],
  cards: [
    {
      description:
        "Superwhisper costs $249.99 for lifetime access to software that runs on hardware you already own. Echo does the same core job for free, under a license anyone can audit.",
      title: "Free is not a compromise",
    },
    {
      description:
        "Superwhisper runs only on macOS. Echo runs on macOS, Windows and Linux, so your workflow follows you between computers and colleagues.",
      title: "Windows and Linux",
    },
    {
      description:
        "Superwhisper is closed source. Echo is MIT-licensed: every line is public, auditable and forkable, so the app can’t disappear on you.",
      title: "Open source",
    },
  ],
  cardsTitle: "Why choose Echo over Superwhisper",
  competitor: "Superwhisper",
  ctaTitle: "Ready to switch?",
  description:
    "Superwhisper is macOS-only and costs up to $249.99. Echo is free, open source and runs on macOS, Windows and Linux, with meetings and speaker labels built in.",
  highlights: [
    "Free forever",
    "On your computer",
    "Open source",
    "Windows and Linux",
    "Meetings",
  ],
  intro:
    "Superwhisper is a polished macOS dictation app, but it costs $249.99 for lifetime access, runs only on macOS and is closed source. Echo is free, works on macOS, Windows and Linux, and is open source under the MIT license.",
  muted: "for every platform",
  rows: [
    {
      competitor: "$8.49/mo · $84.99/yr · $249.99 lifetime",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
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
      competitor: "License required",
      echo: echoFacts.account,
      echoPositive: true,
      feature: "Account or license",
    },
    {
      competitor: "Yes, with local Whisper models",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Works offline",
    },
    {
      competitor: "Yes, with global shortcuts",
      echo: echoFacts.dictation,
      echoPositive: false,
      feature: "Dictation into any app",
    },
    {
      competitor: "Yes, included",
      echo: echoFacts.cleanup,
      echoPositive: false,
      feature: "Cleanup",
    },
    {
      competitor: "Yes, a mode system",
      echo: "Your own prompts for Polish and Chat",
      echoPositive: false,
      feature: "Custom modes",
    },
    {
      competitor: "Whisper’s languages",
      echo: echoFacts.languages,
      echoPositive: false,
      feature: "Languages",
    },
    {
      competitor: "Yes",
      echo: `${echoFacts.speakers}, in meetings`,
      echoPositive: false,
      feature: "Speaker labels",
    },
    {
      competitor: "Yes",
      echo: "History by week, no search yet",
      echoPositive: false,
      feature: "History search",
    },
    {
      competitor: "Yes",
      echo: "Not available",
      echoPositive: false,
      feature: "iOS app",
    },
  ],
  slug: "super-whisper",
  summary:
    "Superwhisper costs $249.99 for lifetime access to software that runs on your own hardware. Echo does the same core job for free, on every platform.",
  title: "The free Superwhisper alternative",
};

const dragon: Comparison = {
  badges: ["Free vs $699", "macOS and Linux", "Whisper"],
  cards: [
    {
      description:
        "Dragon’s proprietary engine dates back to the 1990s. Echo runs OpenAI Whisper, a transformer trained on 680,000 hours of audio that handles accents and many languages, at no cost.",
      title: "Modern speech recognition",
    },
    {
      description:
        "Dragon dropped macOS in 2018, before Apple Silicon Macs arrived. Echo runs natively on macOS, Windows and Linux.",
      title: "Works on macOS and Linux",
    },
    {
      description:
        "Dragon Professional costs $699 and Dragon Legal $799. Echo costs nothing and needs no activation, subscription or license key.",
      title: "$699 vs free",
    },
  ],
  cardsTitle: "Why choose Echo over Dragon",
  competitor: "Dragon",
  ctaTitle: "Ready to switch?",
  description:
    "Dragon costs $699 and runs only on Windows. Echo is free, open source, runs on macOS, Windows and Linux, and uses OpenAI Whisper on your computer.",
  highlights: [
    "Free forever",
    "macOS and Linux",
    "Whisper",
    "Open source",
    "No activation",
  ],
  intro:
    "Dragon costs $699, runs only on Windows and hasn’t supported macOS since 2018. Echo is free, runs on macOS, Windows and Linux, and uses OpenAI Whisper for everyday dictation.",
  muted: "to Dragon",
  rows: [
    {
      competitor: "$699 (Professional) · $799 (Legal)",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
    },
    {
      competitor: "Windows only (Mac version discontinued in 2018)",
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
      competitor: "License activation required",
      echo: echoFacts.account,
      echoPositive: true,
      feature: "Account or activation",
    },
    {
      competitor: "Yes, on your computer",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Works offline",
    },
    {
      competitor: "Nuance’s proprietary model",
      echo: "OpenAI Whisper, multilingual",
      echoPositive: true,
      feature: "Speech model",
    },
    {
      competitor: "Not supported",
      echo: "Supported",
      echoPositive: true,
      feature: "Apple Silicon Macs",
    },
    {
      competitor: "Yes, deep Windows integration",
      echo: echoFacts.dictation,
      echoPositive: false,
      feature: "Dictation into any app",
    },
    {
      competitor: "Full computer control by voice",
      echo: "A few voice commands: open an app, create a note",
      echoPositive: false,
      feature: "Voice control",
    },
    {
      competitor: "Legal and medical vocabularies",
      echo: "Fix words for your names and terms",
      echoPositive: false,
      feature: "Special vocabulary",
    },
    {
      competitor: "Learns your voice over time",
      echo: "Whisper handles many accents out of the box",
      echoPositive: false,
      feature: "Accents",
    },
    {
      competitor: "A few languages",
      echo: echoFacts.languages,
      echoPositive: true,
      feature: "Languages",
    },
  ],
  slug: "dragon",
  summary:
    "Dragon costs $699, dropped macOS in 2018 and won’t run on Apple Silicon. Echo is free, runs everywhere and uses Whisper.",
  title: "The free, modern alternative",
};

const voiceInk: Comparison = {
  badges: ["Free vs $49", "MIT license", "Every platform"],
  cards: [
    {
      description:
        "VoiceInk publishes its source under the GPL, but the app costs $25 to $49. Echo is MIT-licensed and free: download, build or contribute without a license key.",
      title: "Free, not a paid binary",
    },
    {
      description: `VoiceInk needs macOS 14 Sonoma, which rules out Windows, Linux and older Macs. Echo runs on Windows, Linux and ${echoFacts.macos}.`,
      title: "Windows and Linux",
    },
    {
      description:
        "The GPL’s copyleft terms follow anything built on VoiceInk. Echo’s MIT license lets you use, change and build on it with no strings.",
      title: "MIT vs GPL",
    },
  ],
  cardsTitle: "Why choose Echo over VoiceInk",
  competitor: "VoiceInk",
  ctaTitle: "Ready to switch?",
  description:
    "VoiceInk costs $25 to $49 and needs macOS 14. Echo is free, MIT-licensed and runs on macOS, Windows and Linux, all on your computer, with no account.",
  highlights: [
    "Free forever",
    "Windows and Linux",
    "MIT license",
    "No license key",
    "Older Macs",
  ],
  intro:
    "VoiceInk is a good offline dictation app, but it costs up to $49, needs macOS 14 Sonoma and uses the GPL. Echo is free, works on macOS, Windows and Linux, and uses the MIT license.",
  muted: "no license key",
  rows: [
    {
      competitor: "$25 Solo · $39 Personal (2 devices) · $49 Extended",
      echo: echoFacts.price,
      echoPositive: true,
      feature: "Price",
    },
    {
      competitor: "macOS only",
      echo: echoFacts.platforms,
      echoPositive: true,
      feature: "Platforms",
    },
    {
      competitor: "macOS 14 Sonoma or later",
      echo: echoFacts.macos,
      echoPositive: true,
      feature: "macOS version",
    },
    {
      competitor: "GPL v3 (source available, app paid)",
      echo: "MIT license",
      echoPositive: true,
      feature: "License",
    },
    {
      competitor: "License purchase required",
      echo: echoFacts.account,
      echoPositive: true,
      feature: "Account or license",
    },
    {
      competitor: "Yes, local Whisper models",
      echo: echoFacts.processing,
      echoPositive: false,
      feature: "Works offline",
    },
    {
      competitor: "Yes, with a global shortcut",
      echo: echoFacts.dictation,
      echoPositive: false,
      feature: "Dictation into any app",
    },
    {
      competitor: "Power Mode with prompts per app",
      echo: "Clean up and Polish with your own prompts",
      echoPositive: false,
      feature: "Cleanup",
    },
    {
      competitor: "Whisper’s languages",
      echo: echoFacts.languages,
      echoPositive: false,
      feature: "Languages",
    },
    {
      competitor: "Reads on-screen content for context",
      echo: "Not available",
      echoPositive: false,
      feature: "Screen context",
    },
    {
      competitor: "Power Mode switches by app and URL",
      echo: "Not available",
      echoPositive: false,
      feature: "Settings per app",
    },
    {
      competitor: "Expands abbreviations by voice",
      echo: "Fix words corrects misheard names and terms",
      echoPositive: false,
      feature: "Word replacements",
    },
  ],
  slug: "voiceink",
  summary:
    "VoiceInk costs $25 to $49 and needs macOS 14 Sonoma. Echo is MIT-licensed, free and runs on every platform.",
  title: "Truly free, truly cross-platform",
};

export const paidComparisons = [superWhisper, dragon, voiceInk] as const;
