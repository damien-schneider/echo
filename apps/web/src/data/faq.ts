export const faqCategories = [
  { id: "general", label: "General" },
  { id: "models", label: "Models" },
  { id: "privacy", label: "Privacy" },
  { id: "troubleshooting", label: "Troubleshooting" },
] as const;

export type FaqCategory = (typeof faqCategories)[number]["id"];

export interface FaqEntry {
  answer: string;
  category: FaqCategory;
  featured: boolean;
  id: string;
  question: string;
}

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
      "No audio and no text. Echo goes online only to check for updates and to download the models you choose. Recordings stay in a folder on your computer that you can open from Settings.",
    category: "privacy",
    featured: true,
    id: "leaves-computer",
    question: "Does anything leave my computer?",
  },
  {
    answer:
      "macOS 11 or later on Apple Silicon and Intel, Windows 10 or later (64-bit, x64 or ARM64), and Linux with glibc 2.28 or later as a .deb, .rpm or AppImage. Live meeting transcripts with Voxtral Realtime need Apple Silicon and 16 GB of memory.",
    category: "general",
    featured: true,
    id: "computers",
    question: "Which computers does Echo run on?",
  },
  {
    answer:
      "Dictation alone needs 574 MB with the default model. With every job at its default, Echo uses about 6.4 GB. Echo shows each model's size and downloads it only when you choose it.",
    category: "models",
    featured: true,
    id: "disk-space",
    question: "How much disk space do I need?",
  },
  {
    answer:
      "Yes. Once your models are downloaded, dictation, Polish, Chat and meeting notes all run without a connection. Echo needs the internet only to check for updates and to download a new model.",
    category: "general",
    featured: true,
    id: "offline",
    question: "Does it work without an internet connection?",
  },
  {
    answer:
      "Built-in dictation types what it hears. Echo runs Whisper on your computer, learns your names and terms through Vocabulary, rewrites selected text with a local model and takes meeting notes. It works the same way on macOS, Windows and Linux.",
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
      "Download the installer for your system from the download section or from the releases page on GitHub. On first launch, Echo asks for microphone and accessibility access and downloads the dictation model you pick.",
    category: "general",
    featured: false,
    id: "install",
    question: "How do I install Echo?",
  },
  {
    answer:
      "Three: ⌥ Space to dictate into any text field, ⌥ 1 to polish selected text and ⌥ 2 to ask a local model about it.",
    category: "general",
    featured: false,
    id: "shortcuts",
    question: "Which shortcuts does Echo use?",
  },
  {
    answer:
      "Start with Medium for dictation and Qwen3 4B for Polish and Chat, the defaults. Pick Small on computers with less memory, or Large when accuracy matters more than speed.",
    category: "models",
    featured: false,
    id: "which-model",
    question: "Which model should I use?",
  },
  {
    answer:
      "Whisper understands 99 languages and detects which one you speak. It can also translate what you say to English.",
    category: "models",
    featured: false,
    id: "languages",
    question: "Which languages does Echo understand?",
  },
  {
    answer:
      "Your history, captures and meeting recordings stay on your computer, in a folder you can open from Settings. Nothing is uploaded.",
    category: "privacy",
    featured: false,
    id: "recordings",
    question: "Where are my recordings and transcripts stored?",
  },
  {
    answer:
      "Check that the right microphone is selected in Settings and that Echo has microphone access in your system settings. To paste text, Echo also needs accessibility access.",
    category: "troubleshooting",
    featured: false,
    id: "not-transcribing",
    question: "Echo does not pick up my voice",
  },
  {
    answer:
      "Speed depends on your computer and the model. Switch dictation to Small for faster results on computers with less memory.",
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

export function filterFaqEntries(
  entries: readonly FaqEntry[],
  filter: FaqFilter
) {
  const query = filter.query.trim().toLowerCase();
  return entries.filter(
    (entry) =>
      (filter.category === "all" || entry.category === filter.category) &&
      (entry.question.toLowerCase().includes(query) ||
        entry.answer.toLowerCase().includes(query))
  );
}
