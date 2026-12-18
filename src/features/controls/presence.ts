import { useEffect, useState } from "react";
import { parseCssDurationMs } from "@/features/cross-fade/exit-copy-frame";

/** initial: there at first render (no entrance); added: arrived later; exiting: removed, still leaving. */
export type PresencePhase = "initial" | "added" | "exiting";

interface Presence<T> {
  item: T;
  key: string;
  phase: PresencePhase;
}

// PresenceItem's longest exit: a row's height closing over --e-dur-3 (0 with reduced motion).
const exitMs = () =>
  parseCssDurationMs(
    getComputedStyle(document.documentElement).getPropertyValue("--e-dur-3")
  );

const exitingAfter = <T>(
  previous: readonly Presence<T>[],
  kept: ReadonlySet<string>
) => {
  const byAnchor = new Map<string | null, Presence<T>[]>();
  let anchor: string | null = null;
  for (const entry of previous) {
    if (kept.has(entry.key)) {
      anchor = entry.key;
      continue;
    }
    byAnchor.set(anchor, [
      ...(byAnchor.get(anchor) ?? []),
      { ...entry, phase: "exiting" },
    ]);
  }
  return byAnchor;
};

/** Next rendered list: current items in order, removed ones left in place as "exiting". */
export const mergePresence = <T>(
  previous: readonly Presence<T>[],
  items: readonly T[],
  keyOf: (item: T) => string
): Presence<T>[] => {
  const phaseOf = new Map(previous.map((entry) => [entry.key, entry.phase]));
  const current = items.map((item): Presence<T> => {
    const key = keyOf(item);
    const phase = phaseOf.get(key);
    return {
      item,
      key,
      phase: phase === undefined || phase === "exiting" ? "added" : phase,
    };
  });
  const leaving = exitingAfter(previous, new Set(current.map((e) => e.key)));
  return [
    ...(leaving.get(null) ?? []),
    ...current.flatMap((entry) => [entry, ...(leaving.get(entry.key) ?? [])]),
  ];
};

export const settlePresence = <T>(entries: readonly Presence<T>[]) =>
  entries.filter((entry) => entry.phase !== "exiting");

export const usePresence = <T>(
  items: readonly T[],
  keyOf: (item: T) => string
): Presence<T>[] => {
  // Keys, not the array: grouped lists rebuild their arrays on every render.
  const signature = items.map(keyOf).join("\n");
  const [state, setState] = useState(() => ({
    entries: items.map(
      (item): Presence<T> => ({ item, key: keyOf(item), phase: "initial" })
    ),
    signature,
  }));
  if (state.signature !== signature) {
    setState({
      entries: mergePresence(state.entries, items, keyOf),
      signature,
    });
  }
  const leavingKeys = state.entries
    .filter((entry) => entry.phase === "exiting")
    .map((entry) => entry.key)
    .join("\n");
  useEffect(() => {
    if (leavingKeys === "") {
      return;
    }
    const timer = setTimeout(
      () =>
        setState((latest) => ({
          ...latest,
          entries: settlePresence(latest.entries),
        })),
      exitMs()
    );
    return () => clearTimeout(timer);
  }, [leavingKeys]);
  const fresh = new Map(items.map((item) => [keyOf(item), item]));
  return state.entries.map((entry) => ({
    ...entry,
    item: fresh.get(entry.key) ?? entry.item,
  }));
};
