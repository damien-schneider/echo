import { type RefObject, useEffect, useRef, useState } from "react";

interface InView<TElement extends Element> {
  isInView: boolean;
  ref: RefObject<TElement | null>;
}

// A hidden tab counts as out of view, so loops stop there too.
export function useInView<TElement extends Element>(): InView<TElement> {
  const ref = useRef<TElement>(null);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    let isIntersecting = false;
    const update = () =>
      setIsInView(isIntersecting && document.visibilityState === "visible");
    const observer = new IntersectionObserver(
      ([entry]) => {
        isIntersecting = entry?.isIntersecting ?? false;
        update();
      },
      { threshold: 0.2 }
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return { isInView, ref };
}
