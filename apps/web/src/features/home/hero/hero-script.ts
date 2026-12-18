import { splitWords } from "@/components/motion/stagger";

export const heroSteps = [
  { id: "heard", ms: 1400 },
  { id: "pasted", ms: 2600 },
  { id: "cleared", ms: 900 },
  { id: "listening", ms: 3600 },
] as const;

export type HeroStep = (typeof heroSteps)[number]["id"];

const dictatedSentence =
  "Thanks for the notes from Thursday. Let’s move the launch to Monday at ten so Northwind can join.";

// What the island hears is exactly what lands in the mail.
export const dictatedWords = splitWords(dictatedSentence);

export const wordIntervalMs = 170;

export const isIslandOpen = (step: HeroStep) =>
  step === "heard" || step === "listening";

export const isSentencePasted = (step: HeroStep) =>
  step === "heard" || step === "pasted";
