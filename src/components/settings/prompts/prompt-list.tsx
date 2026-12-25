import { Button } from "@ctrl-ui/react/ui/button";
import { PromptEditor } from "@/components/settings/prompts/prompt-editor";
import { SurfaceDots } from "@/components/settings/prompts/surface-chips";
import { useSurfacePromptRefs } from "@/components/settings/prompts/use-prompt-actions";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  NEW_PROMPT_ID,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import { surfacesUsing } from "@/features/prompts/prompt-surfaces";

export const EditPromptButton = ({
  entry,
  onOpen,
}: {
  entry: PromptEntry;
  onOpen: (id: string) => void;
}) => (
  <Button
    aria-label={`${entry.locked ? "Open" : "Edit"} ${entry.name}`}
    iconOnly
    onClick={() => onOpen(entry.id)}
    size="sm"
    variant="ghost"
  >
    <DotIcon name={entry.locked ? "lock" : "pencil"} />
  </Button>
);

interface PromptRowProps {
  entry: PromptEntry;
  onEdit: (id: string) => void;
  surfaces: ReturnType<typeof surfacesUsing>;
}

const PromptRow = ({ entry, onEdit, surfaces }: PromptRowProps) => (
  <li className="hover-fill relative flex gap-3.5 rounded-(--radius-panel) px-2.5 py-3">
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <h3 className="type-row-label text-e-fg-1">
        <button
          className="row-target"
          onClick={() => onEdit(entry.id)}
          type="button"
        >
          {entry.name}
        </button>
      </h3>
      <p className="line-clamp-2 text-[12.5px] text-e-fg-3 leading-normal">
        {entry.instruction}
      </p>
      <SurfaceDots surfaces={surfaces} />
    </div>
    <div className="relative z-1">
      <EditPromptButton entry={entry} onOpen={onEdit} />
    </div>
  </li>
);

export const PromptList = ({ entries }: { entries: PromptEntry[] }) => {
  const editingId = usePromptEditorStore((s) => s.editingId);
  const open = usePromptEditorStore((s) => s.open);
  const close = usePromptEditorStore((s) => s.close);
  const refs = useSurfacePromptRefs();
  return (
    <ul aria-label="Prompts" className="settings-panel flex flex-col">
      {editingId === NEW_PROMPT_ID ? (
        <li className="px-2">
          <PromptEditor current={[]} onClose={close} />
        </li>
      ) : null}
      {entries.map((entry) => {
        const surfaces = surfacesUsing(entry.id, refs);
        return editingId === entry.id ? (
          <li className="px-2" key={entry.id}>
            <PromptEditor current={surfaces} entry={entry} onClose={close} />
          </li>
        ) : (
          <PromptRow
            entry={entry}
            key={entry.id}
            onEdit={open}
            surfaces={surfaces}
          />
        );
      })}
    </ul>
  );
};

export const NewPromptButton = () => {
  const open = usePromptEditorStore((s) => s.open);
  return (
    <Button onClick={() => open(NEW_PROMPT_ID)} size="md" variant="surface">
      <DotIcon name="plus" />
      New prompt
    </Button>
  );
};
