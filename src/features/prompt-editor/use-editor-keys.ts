import { isComposingKey } from "@ctrl-ui/react/hooks/use-trigger-menu";
import { useEffect, useEffectEvent, useRef } from "react";

interface EditorKeys {
  close: () => void;
  run: () => void;
  save: () => void;
}

/** A list of suggestions closes on the document, after the editor has heard the key. */
const closesList = ({ target }: KeyboardEvent) =>
  target instanceof Element && target.getAttribute("aria-expanded") === "true";

const actionFor = (event: KeyboardEvent, keys: EditorKeys) => {
  if (event.key === "Escape") {
    return closesList(event) ? null : keys.close;
  }
  if (!(event.metaKey || event.ctrlKey)) {
    return null;
  }
  if (event.key === "Enter") {
    return keys.run;
  }
  return event.key.toLowerCase() === "s" ? keys.save : null;
};

/** Esc closes, ⌘↩ runs and ⌘S saves from any field of the editor. */
export const useEditorKeys = (keys: EditorKeys) => {
  const editor = useRef<HTMLFieldSetElement>(null);
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    // the variable list and the find bar take their own Escape first
    if (event.defaultPrevented || isComposingKey(event)) {
      return;
    }
    const action = actionFor(event, keys);
    if (action !== null) {
      event.preventDefault();
      action();
    }
  });
  useEffect(() => {
    const element = editor.current;
    const listen = (event: KeyboardEvent) => handleKey(event);
    element?.addEventListener("keydown", listen);
    return () => element?.removeEventListener("keydown", listen);
  }, []);
  return editor;
};
