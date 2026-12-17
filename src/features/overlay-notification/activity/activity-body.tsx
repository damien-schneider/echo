import type { RefObject } from "react";
import { IslandLines } from "@/features/overlay-notification/activity/island-lines";
import { IslandProgress } from "@/features/overlay-notification/activity/island-progress";
import { PendingDots } from "@/features/overlay-notification/activity/pending-dots";
import type { ActivityContent } from "@/features/overlay-notification/message/island-activity";

interface ActivityBodyProps {
  content: ActivityContent;
  isAlert: boolean;
  text: string;
  textScrollRef: RefObject<HTMLOutputElement | null>;
}

const ProgressBody = ({ content }: Pick<ActivityBodyProps, "content">) => {
  const { message, progress } = content;
  return (
    <div className="echo-island-activity-progress">
      <output aria-live="polite" className="echo-island-activity-line">
        <span>{message.title}</span>
        {progress === null ? null : (
          <>
            {" "}
            <span className="echo-island-activity-figure">
              {Math.round(progress)}%
            </span>
          </>
        )}
      </output>
      <IslandProgress label={message.title} percentage={progress} />
    </div>
  );
};

/// The words between the island's glyph and its buttons, drawn the way the layout reads.
export const ActivityBody = ({
  content,
  isAlert,
  text,
  textScrollRef,
}: ActivityBodyProps) => {
  switch (content.layout) {
    case "dictation":
      return null;
    case "live":
      return (
        <output
          aria-live="polite"
          className="echo-island-activity-words scrollbar-hide"
          ref={textScrollRef}
        >
          {text}
        </output>
      );
    case "meeting":
      return (
        <>
          <span aria-hidden="true" className="echo-island-rec-dot" />
          <output
            aria-label="Meeting time"
            className="echo-island-activity-timer"
          >
            {content.message.title}
          </output>
        </>
      );
    case "pending":
      return (
        <>
          <PendingDots />
          <IslandLines isAlert={false} message={content.message} quiet />
        </>
      );
    case "progress":
      return <ProgressBody content={content} />;
    case "status":
      return <IslandLines isAlert={false} message={content.message} quiet />;
    default:
      return <IslandLines isAlert={isAlert} message={content.message} />;
  }
};
