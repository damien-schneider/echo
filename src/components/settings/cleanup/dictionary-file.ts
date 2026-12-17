import { parseDictionaryFile } from "@/components/settings/cleanup/dictionary-entries";
import type { DictionaryEntry } from "@/lib/types";

export const downloadDictionary = (dictionary: readonly DictionaryEntry[]) => {
  const blob = new Blob([JSON.stringify(dictionary, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "echo-dictionary.json";
  link.click();
  URL.revokeObjectURL(url);
};

/** Opens a file picker; resolves with the entries, or null when cancelled or unreadable. */
export const pickDictionaryFile = () =>
  new Promise<DictionaryEntry[] | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      resolve(file ? parseDictionaryFile(await file.text()) : null);
    });
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
