import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { summaryBlocks } from "@/features/meetings/lib/summary-blocks";
import { useSummaryModelName } from "@/features/meetings/settings/use-summary-model-name";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { MonoLabel } from "@/features/settings/mono-label";
import { SettingsSection } from "@/features/settings/settings-section";
import { errorDetail } from "@/lib/async/error-detail";
import { couldnt } from "@/lib/copy";
import { MeetingSummaryError } from "@/lib/llm/meeting-summary";
import { thisDevice } from "@/lib/os";
import { useMeetingStore } from "@/stores/meeting-store";

interface SummaryFailure {
  detail?: string;
  message: string;
  needsSetup: boolean;
}

const toFailure = (error: unknown): SummaryFailure =>
  error instanceof MeetingSummaryError
    ? { message: error.message, needsSetup: true }
    : {
        detail: errorDetail(error),
        message: couldnt("write the summary"),
        needsSetup: false,
      };

function SummaryText({ summary }: { summary: string }) {
  return (
    <div className="flex flex-col px-6 pt-4 pb-1">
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
              className="type-body-sm flex gap-3 py-[7px] text-e-fg-1"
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
          <p className="type-body-sm py-[7px] text-e-fg-1" key={key}>
            {block.text}
          </p>
        );
      })}
    </div>
  );
}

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

// Its button sits on the column's right edge, like every other row action.
const SummaryFailureNote = ({ failure }: { failure: SummaryFailure }) => (
  <div className="flex items-center gap-3 px-6 pt-3" role="alert">
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <p className="type-row-desc text-e-rec-text">{failure.message}</p>
      {failure.detail ? (
        <p className="type-row-desc text-e-fg-3">{failure.detail}</p>
      ) : null}
    </div>
    {failure.needsSetup ? <ChooseLanguageModelButton /> : null}
  </div>
);

// Opens and closes its height, so the summary under it glides instead of jumping.
const FailureNotes = ({ failure }: { failure: SummaryFailure | undefined }) =>
  usePresence(failure ? [failure] : [], () => "failure").map(
    ({ item, key, phase }) => (
      <PresenceItem key={key} phase={phase}>
        <SummaryFailureNote failure={item} />
      </PresenceItem>
    )
  );

export function SummarySection({ meetingId, summary }: SummarySectionProps) {
  const generateSummary = useMeetingStore((state) => state.generateSummary);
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
    <div className="flex flex-col">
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
        headingLevel="h3"
        title="Summary"
      />
      <FailureNotes failure={failure} />
      {summary ? <SummaryText summary={summary} /> : null}
    </div>
  );
}
