import { useEffect, useState } from "react";
import { lastDictationOf } from "@/features/dictate/last-dictation/use-last-dictation";
import {
  useHistorySources,
  useHistorySourcesStore,
} from "@/features/history/feed/history-sources-store";
import { usePolishModel } from "@/features/polish/use-polish-model";
import type { PromptContent } from "@/features/prompt-editor/drafts/prompt-drafts";
import {
  type TryRequest,
  tryStateOf,
  usePromptTryStore,
} from "@/features/prompt-editor/try-it/prompt-try-store";
import { sampleFor } from "@/features/prompt-editor/try-it/sample-text";
import { dataOr } from "@/lib/async/load-state";
import type { PolishStatus } from "@/lib/types";

const DICTATIONS = ["dictations"] as const;

const STATES_WITHOUT_MODEL: readonly PolishStatus["state"][] = [
  "not_downloaded",
  "downloading",
  "verifying",
  "repair",
];

const useSample = () => {
  useHistorySources(DICTATIONS);
  const dictations = useHistorySourcesStore((state) => state.dictations);
  const typed = usePromptTryStore((state) => state.typedSample);
  const dictation = dataOr(lastDictationOf(dictations), null);
  return sampleFor({ dictation: dictation?.transcription_text ?? "", typed });
};

/** Dictation frames speech, Polish frames a selection: a prompt is tried the way it will run. */
const framingOf = (picked: PromptContent["picked"]): TryRequest["framing"] =>
  picked.includes("dictation") && !picked.includes("polish")
    ? "speech"
    : "selection";

interface PromptTryOptions {
  draft: PromptContent;
  /** A built-in runs as itself, not as its wording. */
  locked: boolean;
  promptId: string;
}

export const usePromptTry = ({ draft, locked, promptId }: PromptTryOptions) => {
  const [isOpen, setIsOpen] = useState(false);
  const { status: model } = usePolishModel();
  const sample = useSample();
  const typeSample = usePromptTryStore((store) => store.typeSample);
  const state = usePromptTryStore((store) => tryStateOf(store, promptId));
  const start = usePromptTryStore((store) => store.run);
  const stop = usePromptTryStore((store) => store.stop);
  const leave = usePromptTryStore((store) => store.leave);
  useEffect(() => () => leave(promptId), [leave, promptId]);

  const request: TryRequest = {
    framing: framingOf(draft.picked),
    instruction: draft.instruction.trim(),
    level: locked ? promptId : null,
    text: sample.text,
  };
  const needsModel = STATES_WITHOUT_MODEL.includes(model.state);
  const canRun =
    request.instruction !== "" &&
    request.text.trim() !== "" &&
    !(isOpen && needsModel);
  return {
    canRun,
    isOpen,
    model,
    needsModel,
    request,
    run: () => {
      if (!canRun) {
        return;
      }
      setIsOpen(true);
      if (!needsModel) {
        start(promptId, request);
      }
    },
    sampleLabel: sample.label,
    state,
    stop: () => stop(promptId),
    typeSample,
  };
};

export type PromptTry = ReturnType<typeof usePromptTry>;
