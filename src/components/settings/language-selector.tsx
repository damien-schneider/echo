import { Button } from "@ctrl-ui/react/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@ctrl-ui/react/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { useId, useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  LANGUAGES,
  type TranscriptionLanguage,
} from "@/lib/constants/languages";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

const AUTO_DETECT = "Auto-detect";

/** "Language  Auto-detect ⌄": the label, then a quiet trigger that opens a searchable list. */
export const LanguageSelector = () => {
  const id = useId();
  const selectedLanguage = useSettingOrDefault("selected_language");
  const isLanguageUpdating = useIsSettingUpdating("selected_language");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const [isOpen, setIsOpen] = useState(false);
  // The list's own label ("Auto-detect"), so the trigger and the list agree
  const selectedLanguageName =
    LANGUAGES.find((lang) => lang.value === selectedLanguage)?.label ??
    AUTO_DETECT;
  const handleLanguageSelect = async (language: TranscriptionLanguage) => {
    setIsOpen(false);
    await updateSetting("selected_language", language);
  };
  return (
    <div className="flex items-center gap-2.5">
      <label className="text-[13px] text-e-fg-3" htmlFor={id}>
        Language
      </label>
      <Popover onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <Button
              aria-expanded={isOpen}
              aria-label="Language"
              disabled={isLanguageUpdating}
              id={id}
              role="combobox"
              size="sm"
              variant="ghost"
            />
          }
        >
          <span className="font-medium text-e-fg-1">
            {selectedLanguageName}
          </span>
          <DotIcon className="text-e-fg-3" name="chevron-down" size={12} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64" padding="none">
          <Command>
            <CommandInput placeholder="Search languages…" />
            <CommandList>
              <CommandEmpty>No language found.</CommandEmpty>
              <CommandGroup>
                {LANGUAGES.map((language) => (
                  <CommandItem
                    key={language.value}
                    onSelect={() => handleLanguageSelect(language.value)}
                    value={language.label}
                  >
                    {language.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};
