import { useCopyToClipboard } from "@ctrl-ui/react/hooks/use-copy-to-clipboard";
import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { AnswerInsertion } from "@/features/overlay-chat/conversation/answer-insertion";
import { couldnt } from "@/lib/copy";

const COPIED_MS = 2000;

interface MessageActionProps {
  glyph: DotGlyphName;
  label: string;
  onClick: () => void;
}

const MessageAction = ({ glyph, label, onClick }: MessageActionProps) => (
  <Button
    aria-label={label}
    className="echo-chat-control echo-chat-message-action"
    iconOnly
    onClick={onClick}
    size="sm"
    title={label}
    type="button"
    variant="ghost"
  >
    <DotIcon name={glyph} size={13} />
  </Button>
);

interface AnswerActionsProps {
  insertion: AnswerInsertion | null;
  insertsByKeys: boolean;
  onError: (title: string) => void;
  /// Only the last answer can be asked again.
  retry: (() => void) | null;
  text: string;
}

export const AnswerActions = ({
  insertion,
  insertsByKeys,
  onError,
  retry,
  text,
}: AnswerActionsProps) => {
  const { copyToClipboard, status } = useCopyToClipboard({
    copiedDuration: COPIED_MS,
    onCopyError: () => onError(couldnt("copy this answer")),
  });
  const isCopied = status === "copied";
  return (
    <div className="echo-chat-actions mt-1 -ml-1.5 flex gap-0.5">
      {text && insertion ? (
        <Button
          className="echo-chat-control echo-chat-message-action"
          onClick={() => insertion.insert(text)}
          size="sm"
          type="button"
          variant="ghost"
        >
          {insertion.label}
          <span
            aria-hidden="true"
            className={cn("text-e-fg-3", !insertsByKeys && "invisible")}
          >
            {insertion.keys}
          </span>
        </Button>
      ) : null}
      {text ? (
        <MessageAction
          glyph={isCopied ? "check" : "copy"}
          label={isCopied ? "Copied" : "Copy answer"}
          onClick={() => {
            copyToClipboard(text).catch(() => undefined);
          }}
        />
      ) : null}
      {retry ? (
        <MessageAction glyph="redo" label="Answer again" onClick={retry} />
      ) : null}
    </div>
  );
};

export const EditQuestionAction = ({ onEdit }: { onEdit: () => void }) => (
  <MessageAction glyph="pencil" label="Edit question" onClick={onEdit} />
);
