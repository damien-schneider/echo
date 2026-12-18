import { describe, expect, test } from "bun:test";
import { whisperLanguageCount } from "@/data/models";
import { comparisons, findComparison } from "@/features/compare/comparisons";

const jargon = [/\bLLM\b/, /\bVAD\b/, /tool-calling/i, /\bAI refinement\b/i];
const meetingFeature = /meeting|speaker/i;
const missing = /not yet|not available/i;
const languageCount = /(\d+) languages/g;
const titleCaseInside = /\s[a-z]+\s[A-Z][a-z]/;
const twoCapitalWords = /^[A-Z][a-z]+ [A-Z][a-z]+$/;
const properNoun = /Apple Silicon/;

function copyOf(slug: string) {
  const comparison = findComparison(slug);
  if (!comparison) {
    throw new Error(`No comparison for ${slug}`);
  }
  return [
    comparison.description,
    comparison.summary,
    comparison.title,
    comparison.muted,
    comparison.note ?? "",
    ...comparison.highlights,
    ...comparison.badges,
    ...comparison.cards.flatMap((card) => [card.title, card.description]),
    ...comparison.rows.flatMap((row) => [row.feature, row.echo]),
  ];
}

describe("comparisons", () => {
  test("each competitor has one page", () => {
    const slugs = comparisons.map((comparison) => comparison.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  test("Echo’s column never claims shipped features are missing", () => {
    const echoCells = comparisons.flatMap((comparison) =>
      comparison.rows
        .filter((row) => meetingFeature.test(row.feature))
        .map((row) => row.echo)
    );
    expect(echoCells.filter((cell) => missing.test(cell))).toEqual([]);
  });

  test("language counts come from the Whisper model", () => {
    const counts = comparisons
      .flatMap((comparison) => copyOf(comparison.slug))
      .flatMap((text) => [...text.matchAll(languageCount)])
      .map((match) => Number(match[1]));
    expect(counts.filter((count) => count !== whisperLanguageCount)).toEqual(
      []
    );
  });

  test("copy uses the app’s words, not jargon", () => {
    const jargonUses = comparisons
      .flatMap((comparison) => copyOf(comparison.slug))
      .filter((text) => jargon.some((pattern) => pattern.test(text)));
    expect(jargonUses).toEqual([]);
  });

  test("feature names are in sentence case", () => {
    const titleCase = comparisons
      .flatMap((comparison) => comparison.rows.map((row) => row.feature))
      .filter(
        (feature) =>
          titleCaseInside.test(feature) || twoCapitalWords.test(feature)
      )
      .filter((feature) => !properNoun.test(feature));
    expect(titleCase).toEqual([]);
  });

  test("unknown slugs have no page", () => {
    expect(findComparison("nope")).toBeUndefined();
  });
});
