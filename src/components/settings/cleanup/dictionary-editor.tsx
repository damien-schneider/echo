import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { type KeyboardEvent, useState } from "react";
import { toast } from "sonner";
import {
  mergeEntries,
  saveEntry,
} from "@/components/settings/cleanup/dictionary-entries";
import { DictionaryEntryRow } from "@/components/settings/cleanup/dictionary-entry-row";
import {
  downloadDictionary,
  pickDictionaryFile,
} from "@/components/settings/cleanup/dictionary-file";
import { DotIcon } from "@/components/ui/dot-icon";
import { SettingsSection } from "@/features/settings/settings-section";
import type { DictionaryEntry } from "@/lib/types";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

const EMPTY_DRAFT = { canonical: "", variants: "" };

const CleanupSwitch = () => {
  const enabled = useSettingOrDefault("cleanup_enabled");
  const updating = useIsSettingUpdating("cleanup_enabled");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  return (
    <Switch
      aria-label="Use spelling fixes"
      checked={enabled}
      disabled={updating}
      onCheckedChange={(value) => updateSetting("cleanup_enabled", value)}
    />
  );
};

interface DictionaryMenuProps {
  dictionary: DictionaryEntry[];
  onImport: (entries: DictionaryEntry[]) => void;
}

const DictionaryMenu = ({ dictionary, onImport }: DictionaryMenuProps) => {
  const importFile = async () => {
    const picked = await pickDictionaryFile();
    if (picked.status === "ok") {
      onImport(mergeEntries(dictionary, picked.entries));
    } else if (picked.status === "invalid") {
      toast.error("That file isn’t a list of spelling fixes from Echo.");
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button aria-label="More" iconOnly size="md" variant="ghost" />}
      >
        <DotIcon name="more" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={importFile}>Import JSON…</DropdownMenuItem>
        <DropdownMenuItem
          disabled={dictionary.length === 0}
          onClick={() => downloadDictionary(dictionary)}
        >
          Export JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

interface DraftFieldsProps {
  disabled: boolean;
  draft: typeof EMPTY_DRAFT;
  onDraft: (draft: typeof EMPTY_DRAFT) => void;
  onSubmit: () => void;
}

/** "Heard as → Written as"; Enter in either field saves. */
const DraftFields = ({
  disabled,
  draft,
  onDraft,
  onSubmit,
}: DraftFieldsProps) => {
  const submitOnEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter") {
      event.preventDefault();
      onSubmit();
    }
  };
  return (
    <>
      <Input
        aria-label="Heard as"
        className="min-w-0 flex-1"
        disabled={disabled}
        onChange={(event) =>
          onDraft({ ...draft, variants: event.target.value })
        }
        onKeyDown={submitOnEnter}
        placeholder="Heard as: vox trail, voxtrail"
        value={draft.variants}
      />
      <span aria-hidden="true" className="text-e-fg-4">
        →
      </span>
      <Input
        aria-label="Written as"
        className="min-w-0 flex-1"
        disabled={disabled}
        onChange={(event) =>
          onDraft({ ...draft, canonical: event.target.value })
        }
        onKeyDown={submitOnEnter}
        placeholder="Written as: Voxtral"
        value={draft.canonical}
      />
    </>
  );
};

/** Spelling fixes: what Echo hears → what it writes, applied while the switch is on. */
export const DictionaryEditor = () => {
  const dictionary = useSettingOrDefault("cleanup_dictionary");
  const updating = useIsSettingUpdating("cleanup_dictionary");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editing, setEditing] = useState<string>();
  const [saved, setSaved] = useState<string>();
  const persist = (next: DictionaryEntry[]) =>
    updateSetting("cleanup_dictionary", next);
  const next = saveEntry(dictionary, draft, editing);
  const submit = () => {
    if (next) {
      persist(next);
      setSaved(draft.canonical.trim());
      setDraft(EMPTY_DRAFT);
      setEditing(undefined);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={<CleanupSwitch />}
        description="Echo writes your spelling wherever it hears one of these."
        title="Spelling fixes"
      />
      {dictionary.length > 0 ? (
        <ul className="flex flex-col px-6">
          {dictionary.map((entry) => (
            <DictionaryEntryRow
              disabled={updating}
              entry={entry}
              isNew={entry.canonical === saved}
              key={entry.canonical}
              onEdit={() => {
                setEditing(entry.canonical);
                setDraft({
                  canonical: entry.canonical,
                  variants: entry.variants.join(", "),
                });
              }}
              onRemove={() =>
                persist(dictionary.filter((kept) => kept !== entry))
              }
            />
          ))}
        </ul>
      ) : null}
      <div className="flex items-center gap-2 px-6">
        <DraftFields
          disabled={updating}
          draft={draft}
          onDraft={setDraft}
          onSubmit={submit}
        />
        <Button
          disabled={!next || updating}
          onClick={submit}
          size="md"
          variant="surface"
        >
          {editing ? "Save" : "Add"}
        </Button>
        <DictionaryMenu dictionary={dictionary} onImport={persist} />
      </div>
    </div>
  );
};
