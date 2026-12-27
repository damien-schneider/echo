/** Filled in just before a request; src-tauri/src/features/polish/transform/variables.rs owns the values. */
export const PROMPT_VARIABLES = [
  { detail: "The app in front", name: "app" },
  { detail: "Today’s date", name: "date" },
  { detail: "The text you copied last", name: "clipboard" },
] as const;

export const VARIABLE_PATTERN = /\{\{([^{}\n]+)\}\}/g;

export const isKnownVariable = (name: string) =>
  PROMPT_VARIABLES.some((variable) => variable.name === name.toLowerCase());

export const variableTag = (name: string) => `{{${name}}}`;

const variableNames = (instruction: string) =>
  [...instruction.matchAll(VARIABLE_PATTERN)]
    .map((match) => match[1]?.trim() ?? "")
    .filter((name) => name !== "");

const listed = (names: readonly string[], type: Intl.ListFormatType) =>
  new Intl.ListFormat("en-GB", { type }).format(names.map(variableTag));

export const unknownVariableNote = (instruction: string) => {
  const unknown = new Set(
    variableNames(instruction).filter((name) => !isKnownVariable(name))
  );
  if (unknown.size === 0) {
    return null;
  }
  const known = PROMPT_VARIABLES.map(({ name }) => name);
  return `Echo doesn’t know ${listed([...unknown], "disjunction")}. It fills in ${listed(known, "conjunction")}.`;
};
