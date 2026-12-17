import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { useState } from "react";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { customWordToAdd } from "@/features/dictate/fix-words/custom-word";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

interface FixWordRowProps {
  heard: string;
  onDone: () => void;
}

/** Field + "Add to words" under a dictation, prefilled with the words selected in it. */
export function FixWordRow({ heard, onDone }: FixWordRowProps) {
  const [spelling, setSpelling] = useState(heard.replace(/\s+/g, ""));
  const [problem, setProblem] = useState<string | null>(null);
  const words = useSetting("custom_words") ?? [];
  const updating = useIsSettingUpdating("custom_words");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const addWord = async () => {
    const check = customWordToAdd(spelling, words);
    if ("problem" in check) {
      setProblem(check.problem);
      return;
    }
    await updateSetting("custom_words", [...words, check.word]);
    const saved =
      useSettingsStore.getState().settings?.custom_words.includes(check.word) ??
      true;
    if (saved) {
      toast.success(`Added “${check.word}” to your words`);
      onDone();
    }
  };
  return (
    <form
      className="flex w-full max-w-[396px] flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        addWord();
      }}
    >
      <div className="flex items-center gap-2">
        <Input
          aria-invalid={problem ? true : undefined}
          aria-label={`Correct spelling of “${heard}”`}
          autoFocus
          className="min-w-0 flex-1"
          onChange={(event) => {
            setSpelling(event.target.value);
            setProblem(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              onDone();
            }
          }}
          value={spelling}
        />
        <Button disabled={updating} type="submit" variant="solid">
          <DotIcon name="plus" />
          Add to words
        </Button>
        <Button
          aria-label="Cancel"
          iconOnly
          onClick={onDone}
          size="sm"
          variant="ghost"
        >
          <DotIcon name="close" />
        </Button>
      </div>
      {problem ? (
        <p className="px-3.5 text-[12px] text-e-rec-text" role="alert">
          {problem}
        </p>
      ) : null}
    </form>
  );
}
