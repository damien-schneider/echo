const MAX_WORD_LENGTH = 50;
const UNSAFE_CHARACTERS = /[<>"'&]/g;
const WHITESPACE = /\s/;

export type WordCheck = { word: string } | { problem: string };

/** The custom word to save from what the person typed, or why it can't be saved. */
export const customWordToAdd = (
  input: string,
  existing: readonly string[]
): WordCheck => {
  const word = input.trim().replace(UNSAFE_CHARACTERS, "");
  if (!word) {
    return { problem: "Type the word the way it should be spelled." };
  }
  if (WHITESPACE.test(word)) {
    return { problem: "One word at a time, without spaces." };
  }
  if (word.length > MAX_WORD_LENGTH) {
    return { problem: "That word is too long." };
  }
  if (existing.includes(word)) {
    return { problem: `“${word}” is already in your words.` };
  }
  return { word };
};
