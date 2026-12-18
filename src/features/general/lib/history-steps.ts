export const HISTORY_SIZES = [5, 10, 25, 50, 100, 250, 500, 1000] as const;
const SMALLEST = Math.min(...HISTORY_SIZES);
const LARGEST = Math.max(...HISTORY_SIZES);

/** Next round history size above or below the current one, clamped to the ladder. */
export const stepHistoryLimit = (
  current: number,
  direction: "more" | "fewer"
): number =>
  direction === "more"
    ? (HISTORY_SIZES.find((size) => size > current) ??
      Math.max(current, LARGEST))
    : (HISTORY_SIZES.findLast((size) => size < current) ??
      Math.min(current, SMALLEST));

const oldest = (count: number | null) => {
  if (count === 1) {
    return "the oldest entry";
  }
  return count === null ? "the oldest entries" : `the ${count} oldest entries`;
};

/** Null count: the backend couldn't count, so still ask before deleting. */
export const historyTrimCopy = (count: number | null) => ({
  confirm: `Click again to delete ${oldest(count)}.`,
  done: `Deleted ${oldest(count)}.`,
});
