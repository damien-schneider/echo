import { useState } from "react";

/** 0 until measured. Pass `measure` as its ref. */
export const useElementWidth = <T extends Element>() => {
  const [width, setWidth] = useState(0);
  const measure = (node: T | null) => {
    if (!node) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      const box = entries.at(-1)?.contentRect;
      if (box) {
        setWidth(box.width);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  };
  return { measure, width };
};
