import { z } from "zod";
import { create } from "zustand";
import { errorDetail } from "@/lib/async/error-detail";
import { latestOnly } from "@/lib/async/latest-only";
import { readCommand } from "@/lib/async/load-state";
import { reportFailure } from "@/lib/async/report-failure";

/** What the backend's PromptDraft reads: the prompt on screen, saved or not. */
export interface TryRequest {
  framing: "selection" | "speech";
  instruction: string;
  /** A built-in's id: it runs with its own guards. */
  level: string | null;
  text: string;
}

export interface TryResult {
  elapsedMs: number;
  request: TryRequest;
  text: string;
}

export type TryState =
  | { status: "idle" }
  | { previous: TryResult | null; status: "running" }
  | { result: TryResult; status: "done" }
  | { detail: string | undefined; status: "failed" };

const PromptTrySchema = z
  .object({ elapsed_ms: z.number(), text: z.string() })
  .nullable();

const IDLE: TryState = { status: "idle" };

/** The model runs one try at a time; null only stops the one running. */
const askModel = latestOnly((draft: TryRequest | null) =>
  readCommand("try_prompt", PromptTrySchema, { draft })
);

interface PromptTryStore {
  /** The editor is gone: nobody waits for its answer. */
  leave: (promptId: string) => void;
  promptId: string | null;
  run: (promptId: string, request: TryRequest) => Promise<void>;
  state: TryState;
  stop: (promptId: string) => Promise<void>;
  /** The person's own sample, kept from one prompt to the next; null goes back to the suggested one. */
  typedSample: string | null;
  typeSample: (text: string | null) => void;
}

export const tryStateOf = (
  { promptId, state }: Pick<PromptTryStore, "promptId" | "state">,
  id: string
) => (promptId === id ? state : IDLE);

const doneOrIdle = (result: TryResult | null): TryState =>
  result === null ? IDLE : { result, status: "done" };

const lastResult = (state: TryState) => {
  if (state.status === "done") {
    return state.result;
  }
  return state.status === "running" ? state.previous : null;
};

const answerTo = async (
  request: TryRequest,
  previous: TryResult | null
): Promise<TryState | null> => {
  try {
    const answer = await askModel(request);
    if (!answer.current) {
      return null;
    }
    const done = answer.value;
    return done === null
      ? doneOrIdle(previous)
      : {
          result: { elapsedMs: done.elapsed_ms, request, text: done.text },
          status: "done",
        };
  } catch (error) {
    return { detail: errorDetail(error), status: "failed" };
  }
};

export const usePromptTryStore = create<PromptTryStore>((set, get) => ({
  leave: (promptId) => {
    const isRunning = tryStateOf(get(), promptId).status === "running";
    if (get().promptId === promptId) {
      set({ promptId: null, state: IDLE });
    }
    if (isRunning) {
      askModel(null).catch((error) => reportFailure("stop the prompt", error));
    }
  },
  promptId: null,
  run: async (promptId, request) => {
    const previous = lastResult(tryStateOf(get(), promptId));
    set({ promptId, state: { previous, status: "running" } });
    const state = await answerTo(request, previous);
    if (state !== null) {
      set({ state });
    }
  },
  state: IDLE,
  stop: async (promptId) => {
    const state = tryStateOf(get(), promptId);
    if (state.status !== "running") {
      return;
    }
    set({ state: doneOrIdle(state.previous) });
    try {
      await askModel(null);
    } catch (error) {
      reportFailure("stop the prompt", error);
    }
  },
  typedSample: null,
  typeSample: (typedSample) => set({ typedSample }),
}));
