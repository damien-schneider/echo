import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { customWordToAdd } from "@/features/dictate/fix-words/custom-word";
import { InlineError } from "@/features/load-states/inline-error";
import { MonoLabel } from "@/features/settings/mono-label";
import { cn } from "@/lib/utils";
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
  // mx-1 keeps the focus and invalid rings inside the scroll area, which clips at the column edge.
  <InputGroup className="mx-1 [--cui-field-height:46px] [--cui-field-padding-inline:4px] [--cui-field-radius:23px]">
    <Input
      aria-invalid={invalid ? true : undefined}
      aria-label="Add a word"
      className="ml-[15px]"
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

/** Why Add is off; grows open instead of pushing the words down at once. */
const WordProblem = ({ problem }: { problem: string | null }) => (
  // -mt cancels the section gap while closed.
  <div
    className={cn(
      "-mt-3.5 grid transition-[grid-template-rows,opacity] duration-(--e-dur-2) ease-(--e-ease-out)",
      problem ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"
    )}
  >
    <div className="min-h-0 overflow-hidden">
      <InlineError className="px-6 pt-3.5">{problem}</InlineError>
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
    <ul className="flex flex-wrap gap-y-3 pr-6 pl-[13px]">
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

/** "YOUR WORDS · 20": an add field, then every word; hover one to remove it. */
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
  return (
    <section aria-label="Your words" className="flex flex-col gap-3.5">
      <MonoLabel className="px-6">{`Your words · ${customWords.length}`}</MonoLabel>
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
          onRemove={(word) =>
            updateSetting(
              "custom_words",
              customWords.filter((existing) => existing !== word)
            )
          }
          words={customWords}
        />
      ) : (
        <p className="type-row-desc px-6 text-e-fg-3">
          Add the names and terms you say often. Echo will spell them your way.
        </p>
      )}
    </section>
  );
};
