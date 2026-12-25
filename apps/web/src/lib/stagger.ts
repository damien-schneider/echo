// Literal classes so Tailwind generates them: 0 to 660 ms in 30 ms steps.
const delayClasses = [
  "delay-0",
  "delay-[30ms]",
  "delay-[60ms]",
  "delay-[90ms]",
  "delay-[120ms]",
  "delay-[150ms]",
  "delay-[180ms]",
  "delay-[210ms]",
  "delay-[240ms]",
  "delay-[270ms]",
  "delay-[300ms]",
  "delay-[330ms]",
  "delay-[360ms]",
  "delay-[390ms]",
  "delay-[420ms]",
  "delay-[450ms]",
  "delay-[480ms]",
  "delay-[510ms]",
  "delay-[540ms]",
  "delay-[570ms]",
  "delay-[600ms]",
  "delay-[630ms]",
  "delay-[660ms]",
] as const;

const gridMs = 30;
const stepMs = 60;
const windowMs = 660;
const lastDelay = delayClasses.at(-1) ?? "delay-0";

// Items step 60 ms apart; a longer list shares the window evenly so its last items don't land together.
export function staggerDelay(position: number, count = windowMs / stepMs + 1) {
  const spacing = Math.min(stepMs, windowMs / Math.max(1, count - 1));
  const ms = Math.min(windowMs, position * spacing);
  return delayClasses[Math.round(ms / gridMs)] ?? lastDelay;
}

export interface StaggerWord {
  id: string;
  text: string;
}

// Words keep their position in the id, so repeated words stay distinct keys.
export function splitWords(sentence: string): StaggerWord[] {
  return sentence
    .split(" ")
    .map((text, position) => ({ id: `${position}-${text}`, text }));
}
