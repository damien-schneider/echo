import { whisperLanguageCount } from "@/data/models";
import { systemRequirements } from "@/data/requirements";

// What Echo ships today; every comparison quotes these so a change lands everywhere.
export const echoFacts = {
  account: "Never",
  cleanup: "Clean up with a local language model",
  dictation: "Yes, a global shortcut types into any app",
  exports: "TXT, Markdown, SRT and VTT for meetings",
  fileTranscription: "Yes, drop in audio or video files",
  languages: `${whisperLanguageCount} languages through Whisper`,
  license: "MIT license, fully auditable",
  macos: systemRequirements.macos,
  meetings: "Yes, live, from your mic and the call audio",
  platforms: "macOS, Windows, Linux",
  price: "Free forever",
  processing: "On your computer. Nothing leaves it",
  silence: "Trims silence before transcribing",
  speakers: "Yes, up to four voices (Sortformer)",
  speechModels: "Whisper Small, Medium or Large",
  summaries: "TL;DR, decisions, action items and open questions",
} as const;

export const defaultCtaText = "No account. No cloud. Free forever.";
