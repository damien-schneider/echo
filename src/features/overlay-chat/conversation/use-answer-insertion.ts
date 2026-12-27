import { invoke } from "@tauri-apps/api/core";
import {
  type AnswerInsertion,
  answerInsertion,
} from "@/features/overlay-chat/conversation/answer-insertion";
import type { ChatTextContext } from "@/features/overlay-controls/runtime/overlay-windows";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSettingOrDefault } from "@/stores/settings-store";

/// `null` where Echo can only copy.
export const useAnswerInsertion = (
  selected: ChatTextContext | null,
  onClose: () => void
): AnswerInsertion | null => {
  const { canPaste } = useSystemAbilities();
  const pasteMethod = useSettingOrDefault("paste_method");
  if (!canPaste || pasteMethod === "clipboard_only") {
    return null;
  }
  return answerInsertion({
    insert: (text) => {
      // Rust holds the text until the chat has given the keyboard back
      invoke("insert_chat_answer", { text }).catch(() => undefined);
      onClose();
    },
    platform: getNormalizedOsPlatform(),
    selected,
  });
};
