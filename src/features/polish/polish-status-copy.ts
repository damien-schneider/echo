import type { SystemAbilities } from "@/hooks/use-system-abilities";
import { thisDevice } from "@/lib/os";
import type { PolishStatus } from "@/lib/types";

type PolishState = PolishStatus["state"];

export const polishStatusCopy = {
  downloading: { title: "Downloading the language model…" },
  loading: { title: "Loading Polish…" },
  not_downloaded: { title: "Polish" },
  preparing: { title: "Preparing Polish…" },
  ready: { title: "Polish ready" },
  repair: { title: "Polish couldn’t start" },
  verifying: { title: "Verifying Polish…" },
} as const satisfies Record<PolishState, { title: string }>;

const FIXED_DESCRIPTIONS = {
  downloading: "Polish runs offline once the download finishes.",
  loading: "The first start can take a moment.",
  preparing: "Checking the language model.",
  repair: "Couldn’t start the language model. Choose Repair.",
  verifying: "Checking the model before it can run.",
} as const satisfies Partial<Record<PolishState, string>>;

export const polishStatusDescription = (
  { model, state }: Pick<PolishStatus, "model" | "state">,
  { canReadSelections }: Pick<SystemAbilities, "canReadSelections">
) => {
  if (state === "ready") {
    return `${canReadSelections ? "Select" : "Copy"} text, open the island and click Polish.`;
  }
  if (state !== "not_downloaded") {
    return FIXED_DESCRIPTIONS[state];
  }
  const intro = `Polish rewrites the text you ${canReadSelections ? "select" : "copy"} on ${thisDevice()}.`;
  return model ? `${intro} It needs ${model.name} first.` : intro;
};
