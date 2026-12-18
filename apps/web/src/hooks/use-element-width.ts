import { useEffect, useRef, useState } from "react";

// Null until the first measure (and on the server), so callers can draw at the real size only.
export function useElementWidth<TElement extends Element>() {
  const ref = useRef<TElement>(null);
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setWidth(Math.round(entry.contentRect.width));
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}
