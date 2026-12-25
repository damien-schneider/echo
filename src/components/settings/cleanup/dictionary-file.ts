import { parseDictionaryFile } from "@/components/settings/cleanup/dictionary-entries";
import type { DictionaryEntry } from "@/lib/types";

export const downloadDictionary = (dictionary: readonly DictionaryEntry[]) => {
  const blob = new Blob([JSON.stringify(dictionary, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "echo-spelling-fixes.json";
  link.click();
  URL.revokeObjectURL(url);
};

type PickedDictionary =
  | { status: "cancelled" }
  | { status: "invalid" }
  | { entries: DictionaryEntry[]; status: "ok" };

export const readPickedDictionary = async (
  file: File | undefined
): Promise<PickedDictionary> => {
  if (!file) {
    return { status: "cancelled" };
  }
  const entries = parseDictionaryFile(await file.text());
  return entries ? { entries, status: "ok" } : { status: "invalid" };
};

/** Opens a file picker; cancelling is not an error, an unreadable file is. */
export const pickDictionaryFile = () =>
  new Promise<PickedDictionary>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.addEventListener("change", () => {
      readPickedDictionary(input.files?.[0])
        .then(resolve)
        .catch(() => resolve({ status: "invalid" }));
    });
    input.addEventListener("cancel", () => resolve({ status: "cancelled" }));
    input.click();
  });
