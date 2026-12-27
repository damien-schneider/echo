import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type { PromptTry } from "@/features/prompt-editor/try-it/use-prompt-try";
import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";

const platform = getNormalizedOsPlatform();
const RUN_SHORTCUT = shortcutName(
  platform === "mac" ? "cmd+enter" : "ctrl+enter",
  platform
);

/** One button in one place: it starts a try, then stops it. */
export const TryButton = ({ attempt }: { attempt: PromptTry }) => {
  const isRunning = attempt.state.status === "running";
  return (
    <Button
      aria-keyshortcuts="Meta+Enter Control+Enter"
      className="shrink-0"
      disabled={!(isRunning || attempt.canRun)}
      onClick={isRunning ? attempt.stop : attempt.run}
      size="sm"
      variant="surface"
    >
      <DotIcon name={isRunning ? "stop" : "play"} />
      {isRunning ? "Stop" : "Try it"}
      <span
        aria-hidden="true"
        className={cn("type-hint text-e-fg-3", isRunning && "invisible")}
      >
        {RUN_SHORTCUT}
      </span>
    </Button>
  );
};
