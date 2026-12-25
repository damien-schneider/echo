import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import type { DictionaryEntry } from "@/lib/types";

interface DictionaryEntryRowProps {
  disabled: boolean;
  entry: DictionaryEntry;
  onEdit: () => void;
  onRemove: () => void;
}

/** "vox trail → Voxtral", with Edit and Remove on hover. */
export function DictionaryEntryRow({
  disabled,
  entry,
  onEdit,
  onRemove,
}: DictionaryEntryRowProps) {
  return (
    <li className="group hover-fill -mx-2.5 flex min-h-[30px] items-center gap-2 rounded-full pr-[3px] pl-2.5 text-[12.5px]">
      <span className="min-w-0 truncate text-e-fg-3">
        {entry.variants.length > 0 ? entry.variants.join(", ") : "Any spelling"}
      </span>
      <span aria-hidden="true" className="text-e-fg-4 text-xs">
        →
      </span>
      <span className="shrink-0 font-medium text-e-fg-1">
        {entry.canonical}
      </span>
      <span className="ml-auto flex opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <Button
          aria-label={`Edit ${entry.canonical}`}
          disabled={disabled}
          iconOnly
          onClick={onEdit}
          size="xs"
          variant="ghost"
        >
          <DotIcon name="pencil" />
        </Button>
        <Button
          aria-label={`Remove ${entry.canonical}`}
          disabled={disabled}
          iconOnly
          onClick={onRemove}
          size="xs"
          tone="danger"
          variant="ghost"
        >
          <DotIcon name="trash" />
        </Button>
      </span>
    </li>
  );
}
