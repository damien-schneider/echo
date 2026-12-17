import type { PolishStatus } from "@/lib/types";

export const polishStatusCopy = {
  downloading: {
    description: "Polish runs offline when the download is complete.",
    title: "Downloading Polish…",
  },
  loading: {
    description: "The first start can take a moment.",
    title: "Loading Polish",
  },
  not_downloaded: {
    description: "Polish rewrites your selection on this Mac.",
    title: "Polish",
  },
  preparing: {
    description: "Checking the private local proofreading model.",
    title: "Preparing Polish",
  },
  ready: {
    description: "Select text and press Option/Alt+1 to proofread locally.",
    title: "Polish ready",
  },
  repair: {
    description: "The local model or runtime could not be prepared.",
    title: "The local model failed to start",
  },
  verifying: {
    description: "Checking the model before it can run.",
    title: "Verifying Polish",
  },
} as const;

/// Names the model Rust offers to download; without one the sentence stops at what Polish does.
export const polishStatusDescription = ({
  model,
  state,
}: Pick<PolishStatus, "model" | "state">) => {
  const { description } = polishStatusCopy[state];
  if (state !== "not_downloaded" || model === undefined) {
    return description;
  }
  return `${description} It needs ${model.name} first.`;
};
