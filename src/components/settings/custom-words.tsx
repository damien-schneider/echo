import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { customWordToAdd } from "@/features/dictate/fix-words/custom-word";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** An add field, then every word; hover one to remove it. */
export const CustomWords = () => {
  const customWords = useSetting("custom_words") ?? [];
  const updating = useIsSettingUpdating("custom_words");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const [draft, setDraft] = useState("");
  const check = customWordToAdd(draft, customWords);
  const candidate = "word" in check ? check.word : null;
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
        <InputGroup className="[--cui-field-height:44px] [--cui-field-padding-inline:4px] [--cui-field-radius:22px]">
          <Input
            aria-label="Add a word"
            className="ml-1.5"
            disabled={updating}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                addWord();
              }
            }}
            placeholder="Add a name or term"
            value={draft}
          />
          <InputGroupAddon>
            <Button
              aria-label="Add word"
              disabled={!candidate || updating}
              iconOnly
              onClick={addWord}
              size="md"
              variant="solid"
            >
              <DotIcon name="plus" />
            </Button>
          </InputGroupAddon>
        </InputGroup>
        {customWords.length > 0 ? (
          <ul className="flex flex-wrap gap-y-3 px-0 pb-2">
            {customWords.map((word) => (
              <li key={word}>
                <Button
                  aria-label={`Remove ${word}`}
                  className="group relative [--cui-button-font-weight:400]"
                  disabled={updating}
                  onClick={() => removeWord(word)}
                  size="sm"
                  variant="quiet"
                >
                  {word}
                  <DotIcon
                    className="absolute -right-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                    name="close"
                    size={10}
                  />
                </Button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
};
