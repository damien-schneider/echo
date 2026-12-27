import { useEffect, useEffectEvent, useRef, useState } from "react";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { InlineError } from "@/features/load-states/inline-error";
import {
  deletePastChat,
  type PastChat,
  PastChatsSchema,
} from "@/features/overlay-chat/past/past-chats";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { couldnt, couldntLoad } from "@/lib/copy";
import { dateOfUnixSeconds, dayLabel } from "@/lib/utils/time-format";

interface PastChatRowProps {
  chat: PastChat;
  onDelete: () => Promise<void>;
  onOpen: () => void;
}

const PastChatRow = ({ chat, onDelete, onOpen }: PastChatRowProps) => (
  <li className="echo-chat-past flex min-w-0 items-center gap-1 rounded-xl pr-1 focus-within:bg-e-fill-2 hover:bg-e-fill-2">
    <button
      className="type-row-label flex min-h-8.5 min-w-0 flex-1 cursor-default items-center gap-3 rounded-xl px-3 text-left text-e-fg-1"
      onClick={onOpen}
      type="button"
    >
      <span className="min-w-0 flex-1 truncate">{chat.title}</span>
      <span className="type-row-desc shrink-0 text-e-fg-3">
        {dayLabel(dateOfUnixSeconds(chat.updated_at), new Date())}
      </span>
    </button>
    <ConfirmButton
      glyph="trash"
      iconOnly
      label="Delete"
      onConfirm={onDelete}
      size="sm"
      subject={chat.title}
    />
  </li>
);

const usePastChats = (open: (chat: PastChat) => Promise<void>) => {
  const { load, reload } = useInvokeOnce("list_chats", PastChatsSchema);
  const [problem, setProblem] = useState<string | null>(null);
  const attempt = async (run: () => Promise<unknown>, action: string) => {
    setProblem(null);
    try {
      await run();
    } catch {
      setProblem(couldnt(action));
    }
  };
  return {
    load,
    open: (chat: PastChat) => {
      attempt(() => open(chat), "open this chat");
    },
    problem: load.status === "error" ? couldntLoad("your past chats") : problem,
    remove: (chat: PastChat) =>
      attempt(async () => {
        await deletePastChat(chat.id);
        reload();
      }, "delete this chat"),
  };
};

interface PastChatsListProps {
  onClose: () => void;
  onOpen: (chat: PastChat) => Promise<void>;
}

export const PastChatsList = ({ onClose, onOpen }: PastChatsListProps) => {
  const { load, open, problem, remove } = usePastChats(onOpen);
  const list = useRef<HTMLDivElement>(null);
  const closeOnEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    }
  });
  useEffect(() => {
    const dialog = list.current;
    const listen = (event: KeyboardEvent) => closeOnEscape(event);
    dialog?.focus();
    dialog?.addEventListener("keydown", listen);
    return () => dialog?.removeEventListener("keydown", listen);
  }, []);
  const chats = load.status === "ready" ? load.data : null;
  return (
    <div
      aria-label="Past chats"
      className="flex min-h-0 flex-col gap-1 overflow-y-auto outline-none"
      ref={list}
      role="dialog"
      tabIndex={-1}
    >
      {problem ? <InlineError className="px-3">{problem}</InlineError> : null}
      {chats?.length === 0 ? (
        <p className="type-row-desc px-3 py-2 text-e-fg-3">
          No past chats yet. Each chat is kept on this computer after its first
          answer.
        </p>
      ) : null}
      <ul className="m-0 flex list-none flex-col p-0">
        {chats?.map((chat) => (
          <PastChatRow
            chat={chat}
            key={chat.id}
            onDelete={() => remove(chat)}
            onOpen={() => open(chat)}
          />
        ))}
      </ul>
    </div>
  );
};
