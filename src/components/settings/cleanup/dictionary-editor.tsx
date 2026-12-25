import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { Input } from "@ctrl-ui/react/ui/input";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { DotIcon } from "@echo/ui/dot-icon";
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

/** Enter in either field saves. */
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

interface FixListProps {
  dictionary: DictionaryEntry[];
  disabled: boolean;
  onEdit: (entry: DictionaryEntry) => void;
  onRemove: (entry: DictionaryEntry) => void;
  /** Spelling just saved: its row fades in. */
  saved: string | undefined;
}

const FixList = ({
  dictionary,
  disabled,
  onEdit,
  onRemove,
  saved,
}: FixListProps) => (
  <ul className="flex flex-col px-2.5">
    {dictionary.map((entry) => (
      <DictionaryEntryRow
        disabled={disabled}
        entry={entry}
        isNew={entry.canonical === saved}
        key={entry.canonical}
        onEdit={() => onEdit(entry)}
        onRemove={() => onRemove(entry)}
      />
    ))}
  </ul>
);

const useDictionaryDraft = (
  dictionary: DictionaryEntry[],
  persist: (next: DictionaryEntry[]) => void
) => {
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editing, setEditing] = useState<string>();
  const [saved, setSaved] = useState<string>();
  const next = saveEntry(dictionary, draft, editing);
  return {
    canSubmit: next !== null,
    draft,
    edit: (entry: DictionaryEntry) => {
      setEditing(entry.canonical);
      setDraft({
        canonical: entry.canonical,
        variants: entry.variants.join(", "),
      });
    },
    isEditing: editing !== undefined,
    saved,
    setDraft,
    submit: () => {
      if (next) {
        persist(next);
        setSaved(draft.canonical.trim());
        setDraft(EMPTY_DRAFT);
        setEditing(undefined);
      }
    },
  };
};

export const DictionaryEditor = () => {
  const dictionary = useSettingOrDefault("cleanup_dictionary");
  const updating = useIsSettingUpdating("cleanup_dictionary");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const persist = (next: DictionaryEntry[]) =>
    updateSetting("cleanup_dictionary", next);
  const editor = useDictionaryDraft(dictionary, persist);
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={<CleanupSwitch />}
        description="Echo writes your spelling wherever it hears one of these."
        title="Spelling fixes"
      />
      <div className="settings-panel flex flex-col">
        {dictionary.length > 0 ? (
          <FixList
            dictionary={dictionary}
            disabled={updating}
            onEdit={editor.edit}
            onRemove={(entry) =>
              persist(dictionary.filter((kept) => kept !== entry))
            }
            saved={editor.saved}
          />
        ) : null}
        <div className="flex items-center gap-2 p-1">
          <DraftFields
            disabled={updating}
            draft={editor.draft}
            onDraft={editor.setDraft}
            onSubmit={editor.submit}
          />
          <Button
            disabled={!editor.canSubmit || updating}
            onClick={editor.submit}
            size="md"
            variant="surface"
          >
            {editor.isEditing ? "Save" : "Add"}
          </Button>
          <DictionaryMenu dictionary={dictionary} onImport={persist} />
        </div>
      </div>
    </div>
  );
};
