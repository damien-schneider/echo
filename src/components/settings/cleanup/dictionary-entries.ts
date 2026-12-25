import { z } from "zod";
import type { DictionaryEntry } from "@/lib/types";

const VARIANT_SPLIT = /[\n,]+/;

const sameSpelling = (left: string, right: string) =>
  left.toLowerCase() === right.toLowerCase();

/** "vox trail, voxtrail" → ["vox trail", "voxtrail"], blanks and repeats dropped. */
export const parseVariants = (raw: string) => [
  ...new Set(
    raw
      .split(VARIANT_SPLIT)
      .map((variant) => variant.trim())
      .filter(Boolean)
  ),
];

interface EntryDraft {
  canonical: string;
  variants: string;
}

/** Adds or replaces (when `replacing` names one) an entry; null when the spelling is empty or taken. */
export const saveEntry = (
  dictionary: readonly DictionaryEntry[],
  draft: EntryDraft,
  replacing?: string
): DictionaryEntry[] | null => {
  const canonical = draft.canonical.trim();
  const taken = dictionary.some(
    (entry) =>
      entry.canonical !== replacing && sameSpelling(entry.canonical, canonical)
  );
  if (!canonical || taken) {
    return null;
  }
  const entry = { canonical, variants: parseVariants(draft.variants) };
  if (replacing === undefined) {
    return [...dictionary, entry];
  }
  return dictionary.map((existing) =>
    existing.canonical === replacing ? entry : existing
  );
};

const DictionaryFileSchema = z.array(
  z.object({ canonical: z.string(), variants: z.array(z.string()) })
);

/** Reads an exported dictionary; the first entry wins when spellings repeat. */
export const parseDictionaryFile = (text: string): DictionaryEntry[] | null => {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = DictionaryFileSchema.safeParse(json);
  if (!parsed.success) {
    return null;
  }
  const entries: DictionaryEntry[] = [];
  for (const entry of parsed.data) {
    if (
      !entries.some((kept) => sameSpelling(kept.canonical, entry.canonical))
    ) {
      const variants = entry.variants.filter(
        (variant) => variant.trim() !== ""
      );
      entries.push({ canonical: entry.canonical, variants });
    }
  }
  return entries;
};

const withVariants = (entry: DictionaryEntry, variants: readonly string[]) => ({
  canonical: entry.canonical,
  variants: [...new Set([...entry.variants, ...variants])],
});

/** Adds an imported list to yours; a spelling you already have gains the new variants. */
export const mergeEntries = (
  dictionary: readonly DictionaryEntry[],
  imported: readonly DictionaryEntry[]
): DictionaryEntry[] => {
  const merged = dictionary.map((entry) =>
    withVariants(
      entry,
      imported
        .filter((added) => sameSpelling(added.canonical, entry.canonical))
        .flatMap((added) => added.variants)
    )
  );
  const fresh = imported.filter(
    (added) =>
      !dictionary.some((entry) =>
        sameSpelling(entry.canonical, added.canonical)
      )
  );
  return [...merged, ...fresh];
};
