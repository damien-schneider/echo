import { type RefObject, useEffect, useRef } from "react";

/** Gives the keyboard to a button another part of the screen handed it to. */
export const useFocusWhenDue = (
  isDue: boolean,
  focused: () => void
): RefObject<HTMLButtonElement | null> => {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (isDue) {
      button.current?.focus();
      focused();
    }
  }, [focused, isDue]);
  return button;
};
