import { isComposingKey } from "@ctrl-ui/react/hooks/use-trigger-menu";
import { type KeyboardEvent, type RefObject, useState } from "react";
import {
  matchingChoices,
  movedHighlight,
  slashQuery,
} from "@/features/overlay-chat/prompt-picker/prompt-menu";
import type { ChatPromptChoice } from "@/features/overlay-chat/prompt-picker/use-chat-prompt";

type MenuOpener = "closed" | "pill" | "slash";

export interface MenuChoice {
  choose: () => void;
  detail?: string;
  label: string;
  value: string;
}

interface PromptMenuOptions {
  activeChoice: string;
  choices: ChatPromptChoice["choices"];
  input: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChoosePrompt: (choice: string) => void;
  setInput: (value: string) => void;
  /// The pill names the prompt in use, so only / lists them.
  tools: MenuChoice[];
}

export const usePromptMenu = ({
  activeChoice,
  choices,
  input,
  inputRef,
  onChoosePrompt,
  setInput,
  tools,
}: PromptMenuOptions) => {
  const [opener, setOpener] = useState<MenuOpener>("closed");
  const [highlight, setHighlight] = useState(0);
  const query = opener === "slash" ? (slashQuery(input) ?? "") : "";
  const prompts: MenuChoice[] = choices.map((choice) => ({
    ...choice,
    choose: () => onChoosePrompt(choice.value),
  }));
  const visible = matchingChoices(
    opener === "slash" ? [...prompts, ...tools] : prompts,
    query
  );
  const close = () => {
    setOpener("closed");
    inputRef.current?.focus();
  };
  const choose = (choice: MenuChoice) => {
    if (opener === "slash") {
      setInput("");
    }
    close();
    choice.choose();
  };
  const handleKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((current) => movedHighlight(current, step, visible.length));
    } else if (event.key === "Enter") {
      const highlighted = visible.at(highlight);
      if (highlighted) {
        choose(highlighted);
      }
    } else if (event.key === "Escape") {
      close();
    } else {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
  };
  return {
    activeChoice,
    choose,
    highlight,
    highlightAt: setHighlight,
    isOpen: opener !== "closed",
    label: opener === "slash" ? "Prompts and tools" : "Prompts",
    onInput: (value: string) => {
      setInput(value);
      setHighlight(0);
      if (slashQuery(value) !== null) {
        setOpener("slash");
      } else if (opener === "slash") {
        setOpener("closed");
      }
    },
    onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => {
      if (opener !== "closed" && !isComposingKey(event.nativeEvent)) {
        handleKey(event);
      }
    },
    toggle: () => {
      setHighlight(
        Math.max(
          0,
          visible.findIndex((choice) => choice.value === activeChoice)
        )
      );
      setOpener((current) => (current === "closed" ? "pill" : "closed"));
      inputRef.current?.focus();
    },
    visible,
  };
};

export type PromptMenu = ReturnType<typeof usePromptMenu>;
