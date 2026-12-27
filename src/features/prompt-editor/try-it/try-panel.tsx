import { cn } from "@ctrl-ui/react/lib/cn";
import { LiveStatus } from "@ctrl-ui/react/ui/live-status";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { useId } from "react";
import { InlineError } from "@/features/load-states/inline-error";
import { SkeletonLine } from "@/features/load-states/skeleton";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { DiffText } from "@/features/prompt-editor/diff/diff-text";
import { FieldKey } from "@/features/prompt-editor/field-key";
import type {
  TryRequest,
  TryResult,
} from "@/features/prompt-editor/try-it/prompt-try-store";
import type { PromptTry } from "@/features/prompt-editor/try-it/use-prompt-try";
import { couldnt } from "@/lib/copy";

const MS_PER_SECOND = 1000;

const seconds = (elapsedMs: number) =>
  `${(elapsedMs / MS_PER_SECOND).toFixed(1)} s`;

const isSameRequest = (one: TryRequest, other: TryRequest) =>
  one.framing === other.framing &&
  one.instruction === other.instruction &&
  one.text === other.text;

const ModelNeeded = ({ message }: { message: string }) => (
  <div className="flex flex-col items-start gap-2.5">
    <p className="type-row-desc text-e-fg-2" role="status">
      {message}
    </p>
    <ChooseLanguageModelButton />
  </div>
);

const Sample = ({ attempt }: { attempt: PromptTry }) => {
  const sampleId = useId();
  return (
    <div className="flex flex-col gap-2">
      <FieldKey htmlFor={sampleId}>{attempt.sampleLabel}</FieldKey>
      <Textarea
        id={sampleId}
        onBlur={(event) => {
          if (event.target.value.trim() === "") {
            attempt.typeSample(null);
          }
        }}
        onChange={(event) => attempt.typeSample(event.target.value)}
        value={attempt.request.text}
      />
    </div>
  );
};

const WaitingResult = () => (
  <span aria-hidden="true" className="flex flex-col">
    <SkeletonLine bar="h-2 w-[92%]" type="type-body-sm" />
    <SkeletonLine bar="h-2 w-[58%]" type="type-body-sm" />
  </span>
);

interface ShownResultProps {
  isRunning: boolean;
  label: string;
  result: TryResult | null;
}

const ShownResult = ({ isRunning, label, result }: ShownResultProps) => (
  <div aria-busy={isRunning} className="flex flex-col gap-1.5">
    <div className="flex items-baseline justify-between gap-3">
      <span className="type-row-desc text-e-fg-3">{label}</span>
      {result && !isRunning ? (
        <span className="type-time text-e-fg-3">
          {seconds(result.elapsedMs)}
        </span>
      ) : null}
    </div>
    <div
      className={cn(
        "transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
        isRunning && result && "opacity-50"
      )}
    >
      {result ? (
        <DiffText after={result.text} before={result.request.text} />
      ) : (
        <WaitingResult />
      )}
    </div>
  </div>
);

const Outcome = ({ attempt }: { attempt: PromptTry }) => {
  const { model, request, state } = attempt;
  if (state.status === "idle") {
    return null;
  }
  if (state.status === "failed") {
    return <InlineError detail={state.detail}>{couldnt("run it")}</InlineError>;
  }
  if (state.status === "running") {
    return (
      <ShownResult
        isRunning
        label={model.state === "loading" ? "Loading the model…" : "Result"}
        result={state.previous}
      />
    );
  }
  return (
    <ShownResult
      isRunning={false}
      label={
        isSameRequest(state.result.request, request)
          ? "Result"
          : "Result before your last change"
      }
      result={state.result}
    />
  );
};

const announcement = ({ state }: PromptTry) => {
  if (state.status === "running") {
    return "Running…";
  }
  return state.status === "done" ? `Result: ${state.result.text}` : "";
};

/** The draft on a text of the person's own, and what it makes of it. */
export const TryPanel = ({ attempt }: { attempt: PromptTry }) =>
  attempt.needsModel ? (
    <ModelNeeded message={attempt.model.message} />
  ) : (
    <div className="flex flex-col gap-3">
      <Sample attempt={attempt} />
      <Outcome attempt={attempt} />
      <LiveStatus message={announcement(attempt)} />
    </div>
  );
