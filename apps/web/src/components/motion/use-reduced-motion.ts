import { useSyncExternalStore } from "react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const list = window.matchMedia(reducedMotionQuery);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
}

const prefersReducedMotion = () =>
  window.matchMedia(reducedMotionQuery).matches;

// The server renders the still frame; motion starts after hydration.
const stillOnServer = () => true;

export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, stillOnServer);
}
