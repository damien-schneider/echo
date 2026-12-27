import type { ChatMessage } from "@/features/overlay-chat/chat";
import type { ToolRun } from "@/features/overlay-chat/tools/tool-run";
import type { ChatTextContext } from "@/features/overlay-controls/runtime/overlay-windows";

const latestOf = (messages: ChatMessage[], role: ChatMessage["role"]) =>
  messages.findLast(
    (message) =>
      message.role === role && !message.hidden && message.content.length > 0
  )?.content ?? null;

/// "Save that" and "and bread too" only mean something beside what came before.
export const toolRequest = (
  messages: ChatMessage[],
  context: ChatTextContext | null
) => {
  const asked = messages.findLastIndex((message) => message.role === "user");
  const before = messages.slice(0, asked);
  return {
    earlier: latestOf(before, "user"),
    last_answer: latestOf(before, "assistant"),
    question: messages[asked]?.content ?? "",
    selection: context && `${context.text}${context.rest ?? ""}`,
  };
};

export const isWholeAnswer = (runs: ToolRun[]) =>
  runs.length > 0 && runs.every((run) => run.findings === null);

export const toolFindings = (runs: ToolRun[]): string | null => {
  const findings = runs.flatMap((run) => run.findings ?? []);
  return findings.length > 0 ? findings.join("\n\n") : null;
};
