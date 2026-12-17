import { Button } from "@ctrl-ui/react/ui/button";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  OPEN_REWRITING_MODEL_LABEL,
  openRewritingModelPage,
} from "@/features/meeting/open-rewriting-model-page";
import { summaryBlocks } from "@/features/meetings/lib/summary-blocks";
import { useSummaryModelName } from "@/features/meetings/settings/use-summary-model-name";
import { MonoLabel } from "@/features/settings/mono-label";
import { SettingsSection } from "@/features/settings/settings-section";
import { MeetingSummaryError } from "@/lib/llm/meeting-summary";
import { thisDevice } from "@/lib/os";
import { errorMessage } from "@/lib/utils";
import { useMeetingStore } from "@/stores/meeting-store";

interface SummaryFailure {
  message: string;
  needsSetup: boolean;
}

const toFailure = (error: unknown): SummaryFailure => ({
  message: errorMessage(error, "Couldn't write the summary — try again"),
  needsSetup: error instanceof MeetingSummaryError,
});

const SummaryText = ({ summary }: { summary: string }) => (
  <div className="flex flex-col px-6 py-1">
    {summaryBlocks(summary).map((block, index) => {
      const key = `${index}-${block.text}`;
      if (block.kind === "heading") {
        return (
          <MonoLabel className="pt-3 pb-1 first:pt-1" key={key} tone="faint">
            {block.text}
          </MonoLabel>
        );
      }
      if (block.kind === "point") {
        return (
          <p
            className="flex gap-3 py-[7px] text-[14px] text-e-fg-1 leading-[1.45]"
            key={key}
          >
            <span className="flex h-5 w-[5px] shrink-0 items-center">
              <span className="size-[5px] rounded-full bg-e-fg-2" />
            </span>
            {block.text}
          </p>
        );
      }
      return (
        <p
          className="py-[7px] text-[14px] text-e-fg-1 leading-[1.45]"
          key={key}
        >
          {block.text}
        </p>
      );
    })}
  </div>
);

const summaryCredit = (summary: string | null, modelName: string | null) => {
  if (!summary) {
    return `No summary yet. Echo writes it on ${thisDevice()}.`;
  }
  return modelName
    ? `Written on ${thisDevice()} by ${modelName}.`
    : `Written on ${thisDevice()}.`;
};

interface SummarySectionProps {
  meetingId: number;
  summary: string | null;
}

export const SummarySection = ({ meetingId, summary }: SummarySectionProps) => {
  const generateSummary = useMeetingStore((s) => s.generateSummary);
  const modelName = useSummaryModelName();
  const [writing, setWriting] = useState(false);
  const [failure, setFailure] = useState<SummaryFailure>();
  const write = async () => {
    setWriting(true);
    setFailure(undefined);
    try {
      await generateSummary(meetingId);
    } catch (error) {
      setFailure(toFailure(error));
    } finally {
      setWriting(false);
    }
  };
  const idleLabel = summary ? "Regenerate" : "Write summary";
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          <Button
            disabled={writing}
            onClick={() => {
              write().catch(() => undefined);
            }}
            size="md"
            variant={summary ? "ghost" : "surface"}
          >
            <DotIcon name={summary ? "redo" : "sparkle"} />
            {writing ? "Writing…" : idleLabel}
          </Button>
        }
        description={summaryCredit(summary, modelName)}
        title="Summary"
      />
      {failure ? (
        <div className="flex items-center gap-3 px-6" role="alert">
          <p className="type-row-desc text-e-rec-text">{failure.message}</p>
          {failure.needsSetup ? (
            <Button
              onClick={openRewritingModelPage}
              size="sm"
              variant="surface"
            >
              {OPEN_REWRITING_MODEL_LABEL}
            </Button>
          ) : null}
        </div>
      ) : null}
      {summary ? <SummaryText summary={summary} /> : null}
    </div>
  );
};
