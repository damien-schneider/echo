import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import {
  CHAT_ROLES,
  ChatMessageSchema,
  ChatPromptSchema,
  visibleMessages,
} from "@/features/overlay-chat/chat";
import { ChatTextContextSchema } from "@/features/overlay-controls/runtime/overlay-windows";
import { readCommand } from "@/lib/async/load-state";

const MAX_TITLE_LENGTH = 80;

export const PastChatsSchema = z.array(
  z.object({ id: z.number(), title: z.string(), updated_at: z.number() })
);

export type PastChat = z.infer<typeof PastChatsSchema>[number];

const ChatContentSchema = z.object({
  context: ChatTextContextSchema.nullable(),
  messages: z.array(ChatMessageSchema),
  prompt: ChatPromptSchema.nullable(),
});

type ChatContent = z.infer<typeof ChatContentSchema>;

const oneLine = (text: string) =>
  text.replaceAll(/\s+/g, " ").trim().slice(0, MAX_TITLE_LENGTH).trimEnd();

/// The first question; a prompt that ran by itself is known by its name and its text.
export const chatTitle = ({ context, messages, prompt }: ChatContent) => {
  const question = visibleMessages(messages).find(
    (message) => message.role === CHAT_ROLES.user
  );
  if (question) {
    return oneLine(question.content);
  }
  return oneLine(`${prompt?.name ?? "Chat"}: ${context?.text ?? ""}`);
};

export const chatContent = (content: ChatContent) => JSON.stringify(content);

export const reopenedChat = ({
  content,
  id,
  title,
}: {
  content: string;
  id: number;
  title: string;
}) => {
  const { context, messages, prompt } = ChatContentSchema.parse(
    JSON.parse(content)
  );
  return {
    error: null,
    firstReadId: null,
    isPromptRunArmed: false,
    isQuestionPending: false,
    messages,
    reopened: { context, prompt },
    saved: { id, title },
  };
};

export const readPastChat = async ({ id, title }: PastChat) =>
  reopenedChat({
    content: await readCommand("read_chat", z.string(), { id }),
    id,
    title,
  });

interface ChatToKeep extends ChatContent {
  saved: { id: number; title: string } | null;
}

export const keepChat = async ({ saved, ...chat }: ChatToKeep) => {
  const title = saved?.title ?? chatTitle(chat);
  const id = await readCommand("save_chat", z.number(), {
    content: chatContent(chat),
    id: saved?.id ?? null,
    title,
  });
  return { id, title };
};

export const deletePastChat = (id: number) => invoke("delete_chat", { id });
