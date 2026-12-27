import { Item, ItemGroup } from "@ctrl-ui/react/ui/item";
import { DotIcon } from "@echo/ui/dot-icon";
import { hoverHighlightRef } from "@/features/overlay-chat/prompt-picker/hover-highlight";
import type { PromptMenu } from "@/features/overlay-chat/prompt-picker/use-prompt-menu";

export const PROMPT_MENU_ID = "chat-prompt-menu";

export const promptOptionId = (value: string) => `chat-prompt-${value}`;

export const PromptMenuList = ({ menu }: { menu: PromptMenu }) => {
  if (!menu.isOpen) {
    return null;
  }
  if (menu.visible.length === 0) {
    return (
      <p className="type-row-desc shrink-0 px-3 text-e-fg-3">
        Nothing has this name.
      </p>
    );
  }
  return (
    <ItemGroup
      aria-label={menu.label}
      className="echo-prompt-menu shrink-0 gap-0.5"
      id={PROMPT_MENU_ID}
      ref={hoverHighlightRef(menu.highlightAt)}
      role="listbox"
    >
      {menu.visible.map((choice, index) => (
        <Item
          aria-selected={index === menu.highlight}
          className="echo-prompt-option flex cursor-default items-center justify-between"
          id={promptOptionId(choice.value)}
          key={choice.value}
          onClick={() => menu.choose(choice)}
          onMouseDown={(event) => event.preventDefault()}
          role="option"
        >
          <span className="type-row-label shrink-0 leading-5">
            {choice.label}
          </span>
          {choice.detail ? (
            <span className="type-row-desc min-w-0 truncate pl-4 text-e-fg-3">
              {choice.detail}
            </span>
          ) : null}
          {choice.value === menu.activeChoice ? (
            <DotIcon className="text-e-fg-2" name="check" size={13} />
          ) : null}
        </Item>
      ))}
    </ItemGroup>
  );
};
