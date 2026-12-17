const MAX_WORD_LENGTH = 50;
const UNSAFE_CHARACTERS = /[<>"'&]/g;

/** A word Echo can learn: one token, no markup, not already listed; null otherwise. */
export const cleanCustomWord = (raw: string, existing: readonly string[]) => {
  const word = raw.trim().replace(UNSAFE_CHARACTERS, "");
  const valid =
    word.length > 0 &&
    !word.includes(" ") &&
    word.length <= MAX_WORD_LENGTH &&
    !existing.includes(word);
  return valid ? word : null;
};
