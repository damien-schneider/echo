import { Button } from "@ctrl-ui/react/ui/button";
import { m } from "motion/react";
import { useEffect, useEffectEvent, useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { IslandCloseButton } from "@/features/overlay-notification/activity/island-buttons";

interface TranscriptPanelProps {
  onClose: () => void;
  onCopy: () => Promise<void>;
  onSendToChat: () => Promise<unknown>;
  text: string;
}
const TRANSCRIPT_HEADLINE = "Echo couldn’t place this dictation";
const SEND_FAILED_HEADLINE = "Couldn’t send this to chat. Copy it instead.";
const READING_LINGER_MS = 6000;
const COPIED_LINGER_MS = 2000;
const useDismissCountdown = (
  isCopied: boolean,
  isPaused: boolean,
  onClose: () => void
) => {
  const close = useEffectEvent(onClose);
  const lingerMs = isCopied ? COPIED_LINGER_MS : READING_LINGER_MS;
  useEffect(() => {
    if (isPaused) {
      return;
    }
    const timer = setTimeout(close, lingerMs);
    return () => clearTimeout(timer);
  }, [isPaused, lingerMs]);
  return lingerMs;
};
/// Chat takes the window over when the send lands — closing under it would take the answer down too.
const useSendToChat = (onSendToChat: () => Promise<unknown>) => {
  const [status, setStatus] = useState<"failed" | "idle" | "sending">("idle");
  const send = async () => {
    setStatus("sending");
    try {
      await onSendToChat();
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  };
  return {
    hasFailed: status === "failed",
    isSending: status === "sending",
    send,
  };
};
interface TranscriptActionsProps {
  isCopied: boolean;
  onCopy: () => Promise<void>;
  onSend: () => Promise<void>;
}

const TranscriptActions = ({
  isCopied,
  onCopy,
  onSend,
}: TranscriptActionsProps) => (
  <div className="flex items-center justify-end gap-2">
    <Button
      aria-label="Send the dictated text to Echo chat"
      onClick={onSend}
      size="sm"
      title="Send to chat"
      variant="ghost"
    >
      <DotIcon name="chat" />
      Send to chat
    </Button>
    <Button onClick={onCopy} size="sm" variant="surface">
      <DotIcon name={isCopied ? "check" : "copy"} />
      {isCopied ? "Copied" : "Copy"}
    </Button>
  </div>
);

export const TranscriptPanel = ({
  onClose,
  onCopy,
  onSendToChat,
  text,
}: TranscriptPanelProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const { hasFailed, isSending, send } = useSendToChat(onSendToChat);
  const lingerMs = useDismissCountdown(isCopied, isSending, onClose);
  const copy = async () => {
    await onCopy();
    setIsCopied(true);
  };
  return (
    <dialog
      aria-label="Dictated text Echo could not place"
      className="echo-island-panel m-0 flex flex-col gap-3 border-0"
      open={true}
    >
      <div className="flex items-center gap-2.5">
        <DotIcon className="text-e-fg-2" name="waveform" size={15} />
        <p className="min-w-0 flex-1 truncate text-[12.5px] text-e-fg-3">
          {hasFailed ? SEND_FAILED_HEADLINE : TRANSCRIPT_HEADLINE}
        </p>
        <IslandCloseButton
          label="Dismiss the dictated text"
          onClose={onClose}
          tone="ghost"
        />
      </div>
      <p className="max-h-[68px] overflow-y-auto pr-2 text-[16px] text-e-fg-1 leading-[1.4]">
        {text}
      </p>
      <TranscriptActions isCopied={isCopied} onCopy={copy} onSend={send} />
      {isSending ? null : (
        <m.span
          animate={{ scaleX: 0 }}
          aria-hidden="true"
          className="echo-island-countdown"
          initial={{ scaleX: 1 }}
          key={lingerMs}
          transition={{ duration: lingerMs / 1000, ease: "linear" }}
        />
      )}
    </dialog>
  );
};
