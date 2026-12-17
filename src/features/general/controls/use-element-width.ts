import { type RefObject, useEffect, useRef, useState } from "react";

/** Tracks an element's content width, for drawings laid out in pixels. */
export const useElementWidth = <Element extends HTMLElement>(): [
  RefObject<Element | null>,
  number,
] => {
  const ref = useRef<Element>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setWidth(entry.contentRect.width);
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
};
