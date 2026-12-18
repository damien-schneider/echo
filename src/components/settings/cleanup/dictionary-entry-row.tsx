import { IconAction } from "@/features/controls/icon-action";
import type { DictionaryEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

interface DictionaryEntryRowProps {
  disabled: boolean;
  entry: DictionaryEntry;
  /** Just saved: it fades in; the rest of the list doesn't animate on load. */
  isNew: boolean;
  onEdit: () => void;
  onRemove: () => void;
}

/** "vox trail → Voxtral", with Edit and Remove on hover. */
export function DictionaryEntryRow({
  disabled,
  entry,
  isNew,
  onEdit,
  onRemove,
}: DictionaryEntryRowProps) {
  return (
    <li
      className={cn(
        "group flex min-h-[30px] items-center gap-2 text-[12.5px]",
        isNew && "e-fade-in"
      )}
    >
      <span className="min-w-0 truncate text-e-fg-3">
        {entry.variants.length > 0 ? entry.variants.join(", ") : "Any spelling"}
      </span>
      <span aria-hidden="true" className="shrink-0 text-e-fg-4 text-xs">
        →
      </span>
      <span
        className="min-w-0 truncate font-medium text-e-fg-1"
        title={entry.canonical}
      >
        {entry.canonical}
      </span>
      <span className="ml-auto flex shrink-0 opacity-0 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out) focus-within:opacity-100 group-hover:opacity-100">
        <IconAction
          disabled={disabled}
          glyph="pencil"
          label={`Edit ${entry.canonical}`}
          onClick={onEdit}
          size="sm"
        />
        <IconAction
          disabled={disabled}
          glyph="trash"
          label={`Remove ${entry.canonical}`}
          onClick={onRemove}
          size="sm"
        />
      </span>
    </li>
  );
}
