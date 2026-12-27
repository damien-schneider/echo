import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ToolRun } from "@/features/overlay-chat/tools/tool-run";

/// What Echo did, in its own words, so an answer never has to be taken on trust.
export const ToolSteps = ({ steps }: { steps: ToolRun[] }) => (
  <ul
    aria-label="What Echo did"
    className="m-0 flex list-none flex-col gap-1 p-0"
  >
    {steps.map((step) => (
      <li
        className={cn(
          "type-section-desc flex min-w-0 items-start gap-2 leading-5",
          step.succeeded ? "text-e-fg-2" : "text-e-fg-1"
        )}
        key={step.message}
      >
        <DotIcon
          className="mt-1 shrink-0"
          name={step.succeeded ? "check" : "warning"}
          size={12}
        />
        <span className="min-w-0 cursor-text select-text break-words">
          {step.succeeded ? null : <span className="sr-only">Failed: </span>}
          {step.message}
        </span>
      </li>
    ))}
  </ul>
);
