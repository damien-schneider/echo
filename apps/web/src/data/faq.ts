import {
  dictationDefaultMegabytes,
  formatMegabytes,
  totalDefaultMegabytes,
  whisperLanguageCount,
} from "@/data/models";
import { systemRequirements } from "@/data/requirements";
import {
  defaultShortcuts,
  keysInProse,
  waylandDictateKeys,
} from "@/data/shortcuts";

export const faqCategories = [
  { id: "general", label: "General" },
  { id: "models", label: "Models" },
  { id: "privacy", label: "Privacy" },
  { id: "troubleshooting", label: "Troubleshooting" },
] as const;

type FaqCategory = (typeof faqCategories)[number]["id"];

export interface FaqEntry {
  answer: string;
  category: FaqCategory;
  featured: boolean;
  id: string;
  question: string;
}

const dictateKeys = `${keysInProse(defaultShortcuts.dictate.mac)} on a Mac, ${keysInProse(defaultShortcuts.dictate.pc)} on Windows and Linux (${keysInProse(waylandDictateKeys)} on Wayland)`;
const polishKeys = `${keysInProse(defaultShortcuts.polish.mac)} (${keysInProse(defaultShortcuts.polish.pc)})`;
const chatKeys = `${keysInProse(defaultShortcuts.chat.mac)} (${keysInProse(defaultShortcuts.chat.pc)})`;

export const faqEntries: readonly FaqEntry[] = [
  {
    answer:
      "Echo is a dictation and meeting app that runs on your computer. Press a shortcut to speak into any app, polish or ask about selected text, and get a live transcript and notes for your meetings. Every model runs locally.",
    category: "general",
    featured: false,
    id: "what-is-echo",
    question: "What is Echo?",
  },
  {
    answer:
      "No audio and no text. Echo goes online for updates, to download the models you choose, and to load a web image when a Chat reply contains one. Recordings stay in a folder on your computer that you can open from General › Privacy.",
    category: "privacy",
    featured: true,
    id: "leaves-computer",
    question: "Does anything leave my computer?",
  },
  {
    answer: `Mac: ${systemRequirements.macos}, Apple Silicon or Intel. Windows: ${systemRequirements.windows}, x64 or ARM64. Linux: ${systemRequirements.linux}. Voxtral Realtime, which makes live meeting lines faster, needs ${systemRequirements.voxtral}.`,
    category: "general",
    featured: true,
    id: "computers",
    question: "Which computers does Echo run on?",
  },
  {
    answer: `Dictation alone needs ${formatMegabytes(dictationDefaultMegabytes)} with the default model. With every job at its default, Echo uses about ${formatMegabytes(totalDefaultMegabytes)}. Echo shows each model’s size and downloads it only when you choose it.`,
    category: "models",
    featured: true,
    id: "disk-space",
    question: "How much disk space do I need?",
  },
  {
    answer:
      "Yes. Once your models are downloaded, dictation, Polish, Chat and meeting notes all run without a connection. Echo needs the internet only for updates and to download a new model.",
    category: "general",
    featured: true,
    id: "offline",
    question: "Does it work without an internet connection?",
  },
  {
    answer:
      "Built-in dictation types what it hears. Echo runs Whisper on your computer, learns your names and terms through Fix words, rewrites selected text with a local model and takes meeting notes. It works the same way on macOS, Windows and Linux.",
    category: "general",
    featured: true,
    id: "built-in-dictation",
    question: "How is it different from built-in dictation?",
  },
  {
    answer:
      "Yes. Echo is open source under the MIT license. There is no account, no subscription and no usage limit.",
    category: "general",
    featured: true,
    id: "free",
    question: "Is Echo really free?",
  },
  {
    answer:
      "Download the installer for your system from the download section or from the releases page on GitHub. On first launch, Echo asks for microphone access (and accessibility access on a Mac) and downloads the dictation model you pick.",
    category: "general",
    featured: false,
    id: "install",
    question: "How do I install Echo?",
  },
  {
    answer: `${dictateKeys} dictates into any text field. ${polishKeys} polishes selected text and ${chatKeys} asks a local model about it. Press Shift twice to save a selection for later. Change them in Dictate › Record and Selection › Keys.`,
    category: "general",
    featured: false,
    id: "shortcuts",
    question: "Which shortcuts does Echo use?",
  },
  {
    answer:
      "Start with Medium for dictation and Qwen3 4B for Polish and Chat, the defaults. Pick Small on computers with less memory, or Large when accuracy matters more than speed. Switch in Dictate › Transcribe and Selection › Model.",
    category: "models",
    featured: false,
    id: "which-model",
    question: "Which model should I use?",
  },
  {
    answer: `Whisper understands ${whisperLanguageCount} languages and detects which one you speak. Dictate › Transcribe lists the common ones, and Echo can also translate what you say to English.`,
    category: "models",
    featured: false,
    id: "languages",
    question: "Which languages does Echo understand?",
  },
  {
    answer:
      "Your history, captures and meeting recordings stay on your computer, in a folder you can open from General › Privacy. Nothing is uploaded.",
    category: "privacy",
    featured: false,
    id: "recordings",
    question: "Where are my recordings and transcripts stored?",
  },
  {
    answer:
      "Check that the right microphone is selected in Dictate › Record and that Echo has microphone access in your system settings. On a Mac, Echo also needs accessibility access to paste text.",
    category: "troubleshooting",
    featured: false,
    id: "not-transcribing",
    question: "Echo doesn’t pick up my voice",
  },
  {
    answer:
      "Speed depends on your computer and the model. Switch dictation to Small in Dictate › Transcribe for faster results on computers with less memory.",
    category: "troubleshooting",
    featured: false,
    id: "slow",
    question: "Transcription is slow",
  },
];

export const featuredFaqEntries = faqEntries.filter((entry) => entry.featured);

export function faqPageSchema(entries: readonly FaqEntry[]) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
      name: entry.question,
    })),
  });
}

export interface FaqFilter {
  category: FaqCategory | "all";
  query: string;
}

export function matchesFaqFilter(entry: FaqEntry, filter: FaqFilter) {
  const query = filter.query.trim().toLowerCase();
  return (
    (filter.category === "all" || entry.category === filter.category) &&
    (entry.question.toLowerCase().includes(query) ||
      entry.answer.toLowerCase().includes(query))
  );
}

export function filterFaqEntries(
  entries: readonly FaqEntry[],
  filter: FaqFilter
) {
  return entries.filter((entry) => matchesFaqFilter(entry, filter));
}
