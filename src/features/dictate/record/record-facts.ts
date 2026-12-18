export const startedWithFact = (keys: readonly string[], holdToTalk: boolean) =>
  `${keys.join(" ")}, ${holdToTalk ? "held down" : "pressed once"}`;
