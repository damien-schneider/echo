import { DotIcon } from "@/components/ui/dot-icon";
import type { IslandMessage } from "@/features/overlay-notification/message/island-message";
import { cn } from "@/lib/utils";

interface IslandLinesProps {
  isAlert: boolean;
  message: IslandMessage;
  /// Work still running reads quieter than a message waiting on you.
  quiet?: boolean;
}

const ENDS_SENTENCE = /[.!?…]$/;

/// Glyph, then the line that says what happened and the one that says what to do.
export const IslandLines = ({ isAlert, message, quiet }: IslandLinesProps) => (
  <>
    {message.glyph ? (
      <DotIcon
        className={cn(quiet ? "text-e-fg-2" : "text-e-fg-1")}
        name={message.glyph}
        size={14}
      />
    ) : null}
    <output
      aria-live={isAlert ? "assertive" : "polite"}
      className="flex min-w-0 flex-1 flex-col gap-[3px]"
      role={isAlert ? "alert" : undefined}
    >
      <span
        className={cn(
          "line-clamp-2 text-[13px] leading-[17px]",
          quiet ? "text-e-fg-2" : "text-e-fg-1"
        )}
        title={message.title}
      >
        {message.title}
        {message.hint && !ENDS_SENTENCE.test(message.title) ? (
          <span className="sr-only">.</span>
        ) : null}
      </span>
      {message.hint ? (
        <span
          className="line-clamp-2 text-[12px] text-e-fg-3 leading-[15px]"
          title={message.hint}
        >
          {" "}
          {message.hint}
        </span>
      ) : null}
    </output>
  </>
);
