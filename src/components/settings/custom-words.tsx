import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { IconAction } from "@/features/controls/icon-action";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { customWordToAdd } from "@/features/dictate/fix-words/custom-word";
import { InlineError } from "@/features/load-states/inline-error";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

interface WordFieldProps {
  canAdd: boolean;
  disabled: boolean;
  draft: string;
  invalid: boolean;
  onAdd: () => void;
  onDraft: (draft: string) => void;
}

const WordField = ({
  canAdd,
  disabled,
  draft,
  invalid,
  onAdd,
  onDraft,
}: WordFieldProps) => (
  // overflow-visible keeps the Add button's shadow whole; a 4 px inset keeps it concentric.
  <InputGroup className="overflow-visible [--cui-field-height:44px] [--cui-field-padding-inline:4px] [--cui-field-radius:22px]">
    <Input
      aria-invalid={invalid ? true : undefined}
      aria-label="Add a word"
      className="ml-1.5"
      disabled={disabled}
      onChange={(event) => onDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          onAdd();
        }
      }}
      placeholder="Add a name or term"
      value={draft}
    />
    <InputGroupAddon>
      <IconAction
        disabled={!canAdd || disabled}
        glyph="plus"
        label="Add word"
        onClick={onAdd}
        variant="solid"
      />
    </InputGroupAddon>
  </InputGroup>
);

/** Grows open instead of pushing the words down at once. */
const WordProblem = ({ problem }: { problem: string | null }) => (
  // -mt cancels the panel's gap while closed.
  <div
    className={cn(
      "-mt-3 grid transition-[grid-template-rows,opacity] duration-(--e-dur-2) ease-(--e-ease-out)",
      problem ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
    )}
  >
    <div className="min-h-0 overflow-hidden">
      <InlineError className="px-2.5 pt-3">{problem}</InlineError>
    </div>
  </div>
);

interface WordChipsProps {
  disabled: boolean;
  onRemove: (word: string) => void;
  words: readonly string[];
}

const WordChips = ({ disabled, onRemove, words }: WordChipsProps) => {
  const chips = usePresence(words, (word) => word);
  return (
    <ul className="flex flex-wrap gap-y-3 pb-2">
      {chips.map(({ item: word, key, phase }) => (
        <PresenceItem
          as="li"
          className="max-w-full"
          key={key}
          layout="inline"
          phase={phase}
        >
          <Button
            aria-label={`Remove ${word}`}
            className="group relative max-w-full [--cui-button-font-weight:400]"
            disabled={disabled}
            onClick={() => onRemove(word)}
            size="sm"
            variant="quiet"
          >
            <span className="min-w-0 truncate">{word}</span>
            <DotIcon
              className="absolute -right-1 opacity-0 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out) group-hover:opacity-100 group-focus-visible:opacity-100"
              name="close"
              size={10}
            />
          </Button>
        </PresenceItem>
      ))}
    </ul>
  );
};

export const CustomWords = () => {
  const customWords = useSettingOrDefault("custom_words");
  const updating = useIsSettingUpdating("custom_words");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const [draft, setDraft] = useState("");
  const check = customWordToAdd(draft, customWords);
  const candidate = "word" in check ? check.word : null;
  const problem = draft.trim() && "problem" in check ? check.problem : null;
  const addWord = () => {
    if (candidate) {
      updateSetting("custom_words", [...customWords, candidate]);
      setDraft("");
    }
  };
  const removeWord = (word: string) =>
    updateSetting(
      "custom_words",
      customWords.filter((existing) => existing !== word)
    );
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        description="Names and terms Echo should spell your way."
        title="Your words"
      />
      <div className="settings-panel flex flex-col gap-3">
        <WordField
          canAdd={candidate !== null}
          disabled={updating}
          draft={draft}
          invalid={problem !== null}
          onAdd={addWord}
          onDraft={setDraft}
        />
        <WordProblem problem={problem} />
        {customWords.length > 0 ? (
          <WordChips
            disabled={updating}
            onRemove={removeWord}
            words={customWords}
          />
        ) : null}
      </div>
    </div>
  );
};
