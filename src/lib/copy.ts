/** Same words for the same event on every surface; src-tauri/src/copy.rs mirrors the backend half. */

export const DOWNLOAD_FAILED =
  "Download failed. Check your connection, then retry.";

/** Button that reloads something that failed to load. */
export const TRY_AGAIN = "Try again";

/** Button that re-runs a failed download or update. */
export const RETRY = "Retry";

/** "Couldn’t delete the entry. Try again." */
export const couldnt = (action: string) => `Couldn’t ${action}. Try again.`;

/** "Couldn’t load your meetings": a panel title, so no closing period. */
export const couldntLoadTitle = (thing: string) => `Couldn’t load ${thing}`;

/** "Couldn’t load your meetings." Pair it with a Try again button. */
export const couldntLoad = (thing: string) => `${couldntLoadTitle(thing)}.`;

/** Second-click confirmation in the button's own verb: "Delete prompt" → "Click again to delete". */
export const clickAgainTo = (label: string) =>
  `Click again to ${(label.split(" ")[0] ?? label).toLowerCase()}`;
