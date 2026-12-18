import { useEffect } from "react";
import { create } from "zustand";
import {
  selectionSpanIn,
  type TextSpan,
  trimSelection,
} from "@/features/history/fix-word/fix-word";

/** Marks text a selection can turn into a custom word; the value is the entry's key. */
export const FIX_WORDS_ATTRIBUTE = "data-fix-words";

interface FixWordTarget {
  entryKey: string;
  span: TextSpan;
}

interface FixWordStore {
  clear: () => void;
  target: FixWordTarget | null;
}

export const useFixWordStore = create<FixWordStore>()((set) => ({
  clear: () => set({ target: null }),
  target: null,
}));

const targetOfSelection = (): FixWordTarget | null => {
  const anchor = window.getSelection()?.anchorNode;
  const element =
    anchor instanceof Element ? anchor : (anchor?.parentElement ?? null);
  const textElement = element?.closest<HTMLElement>(`[${FIX_WORDS_ATTRIBUTE}]`);
  const entryKey = textElement?.getAttribute(FIX_WORDS_ATTRIBUTE);
  if (!(textElement && entryKey)) {
    return null;
  }
  const span = selectionSpanIn(textElement);
  const words = span
    ? trimSelection(textElement.textContent ?? "", span)
    : null;
  return words ? { entryKey, span: words } : null;
};

/** Selecting words in a dictation opens its "Add to words" field. */
export const useFixWordSelection = () => {
  useEffect(() => {
    const onMouseUp = () => {
      const target = targetOfSelection();
      if (target) {
        useFixWordStore.setState({ target });
      }
    };
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      document.removeEventListener("mouseup", onMouseUp);
      useFixWordStore.getState().clear();
    };
  }, []);
};
