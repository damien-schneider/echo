const MAX_SELECTION_LENGTH = 60;
const EDGE_NOISE = /[\s.,;:!?()[\]{}"“”‘’]/;

export interface TextSpan {
  end: number;
  start: number;
}

/** Shrinks a selection to the words in it; null when nothing worth fixing is selected. */
export const trimSelection = (
  text: string,
  span: TextSpan
): TextSpan | null => {
  let { start, end } = span;
  while (start < end && EDGE_NOISE.test(text.charAt(start))) {
    start += 1;
  }
  while (end > start && EDGE_NOISE.test(text.charAt(end - 1))) {
    end -= 1;
  }
  const length = end - start;
  if (length === 0 || length > MAX_SELECTION_LENGTH) {
    return null;
  }
  return text.slice(start, end).includes("\n") ? null : { end, start };
};

/** Where the current selection sits inside `element`'s text, if it is inside it. */
export const selectionSpanIn = (element: HTMLElement): TextSpan | null => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (!element.contains(range.commonAncestorContainer)) {
    return null;
  }
  const before = document.createRange();
  before.selectNodeContents(element);
  before.setEnd(range.startContainer, range.startOffset);
  const start = before.toString().length;
  return { end: start + range.toString().length, start };
};
