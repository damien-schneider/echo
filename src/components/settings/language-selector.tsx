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
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { SettingRow } from "@/features/settings/setting-row";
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

const LanguageList = ({
  onSelect,
}: {
  onSelect: (language: TranscriptionLanguage) => void;
}) => (
  <Command>
    <CommandInput placeholder="Search languages…" />
    <CommandList>
      <CommandEmpty>No language found.</CommandEmpty>
      <CommandGroup>
        {LANGUAGES.map((language) => (
          <CommandItem
            key={language.value}
            onSelect={() => onSelect(language.value)}
            value={language.label}
          >
            {language.label}
          </CommandItem>
        ))}
      </CommandGroup>
    </CommandList>
  </Command>
);

export const LanguageSelector = () => {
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
    <SettingRow title="Spoken language">
      <Popover onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <Button
              aria-expanded={isOpen}
              aria-label="Spoken language"
              disabled={isLanguageUpdating}
              role="combobox"
              size="md"
              variant="surface"
            />
          }
        >
          <span className="font-medium text-e-fg-1">
            {selectedLanguageName}
          </span>
          <DotIcon className="text-e-fg-3" name="chevron-down" size={12} />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-64" padding="none">
          <LanguageList onSelect={handleLanguageSelect} />
        </PopoverContent>
      </Popover>
    </SettingRow>
  );
};
