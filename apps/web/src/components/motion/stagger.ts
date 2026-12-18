// Literal classes so Tailwind generates them.
const listDelays = [
  "delay-0",
  "delay-[60ms]",
  "delay-[120ms]",
  "delay-[180ms]",
  "delay-[240ms]",
  "delay-[300ms]",
  "delay-[360ms]",
  "delay-[420ms]",
  "delay-[480ms]",
  "delay-[540ms]",
  "delay-[600ms]",
  "delay-[660ms]",
] as const;

const lastDelay = listDelays.at(-1) ?? "delay-0";

// Items past the list share the last delay instead of waiting longer.
export function staggerDelay(position: number) {
  return listDelays[position] ?? lastDelay;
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
