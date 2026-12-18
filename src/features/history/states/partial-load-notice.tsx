import type {
  SourceFailure,
  SourceName,
} from "@/features/history/feed/history-feed";
import { CouldntLoad } from "@/features/load-states/couldnt-load";

/** What each source is called when it fails to load. */
export const SOURCE_SUBJECTS: Record<SourceName, string> = {
  captures: "your captures",
  dictations: "your transcriptions",
  typed: "your typed text",
};

interface PartialLoadNoticeProps {
  failures: readonly SourceFailure[];
  onRetry: () => void;
}

/** Above the entries that did load: which kinds are missing, and a way to load them again. */
export function PartialLoadNotice({
  failures,
  onRetry,
}: PartialLoadNoticeProps) {
  return (
    <div className="flex px-6">
      <CouldntLoad
        detail={failures[0]?.detail}
        layout="inline"
        onRetry={onRetry}
        subject={failures
          .map((failure) => SOURCE_SUBJECTS[failure.source])
          .join(" or ")}
      />
    </div>
  );
}
