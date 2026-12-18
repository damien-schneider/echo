export type LatestResult<T> = { current: false } | { current: true; value: T };

/** Wraps a loader so only its newest call reports: older calls that settle later come back `current: false`. */
export const latestOnly = <Args extends unknown[], T>(
  load: (...args: Args) => Promise<T>
) => {
  let newest = 0;
  return async (...args: Args): Promise<LatestResult<T>> => {
    newest += 1;
    const call = newest;
    try {
      const value = await load(...args);
      return call === newest ? { current: true, value } : { current: false };
    } catch (error) {
      if (call !== newest) {
        return { current: false };
      }
      throw error;
    }
  };
};
