import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { z } from "zod";
import type { ChatPrompt } from "@/features/overlay-chat/chat";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import {
  choiceFromPromptRef,
  PROMPT_SURFACES,
  promptRefFromChoice,
  surfaceChoices,
} from "@/features/prompts/prompt-surfaces";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { dataOr } from "@/lib/async/load-state";

const ChatPromptRefSchema = z.string().nullable();

export interface ChatPromptChoice {
  activeChoice: string;
  choices: { label: string; value: string }[];
  choose: (choice: string) => Promise<void>;
  isReady: boolean;
  label: string;
  prompt: ChatPrompt | null;
}

export const useChatPrompt = (): ChatPromptChoice => {
  const library = usePromptLibraryStore((s) => s.library);
  const loadLibrary = usePromptLibraryStore((s) => s.load);
  // a prompt that can't be read leaves the chat on its default
  const remembered = useInvokeOnce("get_chat_prompt", ChatPromptRefSchema).load;
  const [chosen, setChosen] = useState<{ id: string | null } | null>(null);
  useEffect(() => {
    loadLibrary();
  }, [loadLibrary]);
  const entries = dataOr(library, []);
  const activeId = chosen === null ? dataOr(remembered, null) : chosen.id;
  const prompt = entries.find((entry) => entry.id === activeId) ?? null;
  return {
    activeChoice: choiceFromPromptRef(prompt?.id),
    choices: surfaceChoices("chat", entries),
    choose: async (choice) => {
      const id = promptRefFromChoice(choice);
      setChosen({ id });
      await invoke("set_chat_prompt", { prompt: id });
    },
    isReady:
      (chosen !== null || remembered.status !== "loading") &&
      library.status !== "loading",
    label: prompt?.name ?? PROMPT_SURFACES.chat.emptyLabel,
    prompt,
  };
};
