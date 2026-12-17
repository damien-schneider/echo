import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import {
  choiceFromPromptRef,
  PROMPT_SURFACES,
  type PromptSurface,
  promptRefFromChoice,
  surfaceChoices,
} from "@/features/prompts/prompt-surfaces";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

interface SurfacePromptPickerProps {
  label: string;
  surface: PromptSurface;
}

/** Borderless "Natural ▾" picker for the prompt a surface runs. */
export const SurfacePromptPicker = ({
  label,
  surface,
}: SurfacePromptPickerProps) => {
  const { setting } = PROMPT_SURFACES[surface];
  const current = useSetting(setting);
  const isUpdating = useIsSettingUpdating(setting);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const library = usePromptLibraryStore((s) => s.library);
  const entries = library.status === "ready" ? library.entries : [];
  const choices = surfaceChoices(surface, entries);
  return (
    <Select
      disabled={isUpdating || library.status !== "ready"}
      items={choices}
      onValueChange={(choice) =>
        updateSetting(setting, promptRefFromChoice(choice))
      }
      value={choiceFromPromptRef(current)}
    >
      <SelectTrigger
        aria-label={label}
        className="[--cui-field-background:transparent] [--cui-field-shadow:none]"
        variant="ghost"
      >
        <SelectValue
          placeholder={library.status === "error" ? "Unavailable" : "Loading…"}
        />
      </SelectTrigger>
      <SelectContent align="end">
        {choices.map((choice) => (
          <SelectItem key={choice.value} value={choice.value}>
            {choice.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};
