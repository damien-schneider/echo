import { useState } from "react";

/** True once `value` has differed from its first render: motion answers a change, never the first paint. */
export const useHasChanged = (value: unknown) => {
  const [first] = useState(value);
  const [hasChanged, setHasChanged] = useState(false);
  if (!(hasChanged || Object.is(value, first))) {
    setHasChanged(true);
  }
  return hasChanged || !Object.is(value, first);
};
