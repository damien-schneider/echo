const MAX_SAMPLE_LENGTH = 600;
const LAST_WORD = /\s\S*$/;

export const EXAMPLE_TEXT =
  "hey sarah um i think we should of move the meeting to tuesday at 3, can you let the team no before lunch";

/** Short enough to answer in a moment, cut between two words. */
const startOf = (text: string) => {
  if (text.length <= MAX_SAMPLE_LENGTH) {
    return text;
  }
  const start = text.slice(0, MAX_SAMPLE_LENGTH);
  const lastBreak = start.search(LAST_WORD);
  return lastBreak > 0 ? start.slice(0, lastBreak) : start;
};

const suggestedSample = (dictation: string) => {
  if (dictation === "") {
    return { label: "An example", text: EXAMPLE_TEXT };
  }
  const text = startOf(dictation);
  return {
    label:
      text === dictation
        ? "Your last dictation"
        : "The start of your last dictation",
    text,
  };
};

interface SampleSources {
  dictation: string;
  /** Null until the person types their own. */
  typed: string | null;
}

export const sampleFor = ({ dictation, typed }: SampleSources) => {
  const suggested = suggestedSample(dictation.trim());
  return typed === null || typed === suggested.text
    ? suggested
    : { label: "Your text", text: typed };
};
