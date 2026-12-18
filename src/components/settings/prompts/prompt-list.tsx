import { Button } from "@ctrl-ui/react/ui/button";
import { PromptEditor } from "@/components/settings/prompts/prompt-editor";
import { SurfaceDots } from "@/components/settings/prompts/surface-chips";
import { useSurfacePromptRefs } from "@/components/settings/prompts/use-prompt-actions";
import { DotIcon } from "@/components/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  NEW_PROMPT_ID,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import { surfacesUsing } from "@/features/prompts/prompt-surfaces";
import { INFO_ROW_CLASS, InfoList } from "@/features/settings/setting-row";
import { cn } from "@/lib/utils";

export const EditPromptButton = ({
  entry,
  onOpen,
}: {
  entry: PromptEntry;
  onOpen: (id: string) => void;
}) => (
  <IconAction
    glyph="pencil"
    label={`${entry.locked ? "Open" : "Edit"} ${entry.name}`}
    onClick={() => onOpen(entry.id)}
    size="sm"
  />
);

interface PromptRowProps {
  entry: PromptEntry;
  onEdit: (id: string) => void;
  surfaces: ReturnType<typeof surfacesUsing>;
}

const PromptRow = ({ entry, onEdit, surfaces }: PromptRowProps) => (
  <li className={cn("flex gap-3.5", INFO_ROW_CLASS)}>
    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
      <h3 className="type-row-label text-e-fg-1">{entry.name}</h3>
      <p className="line-clamp-2 text-[12.5px] text-e-fg-3 leading-normal">
        {entry.instruction}
      </p>
      <SurfaceDots surfaces={surfaces} />
    </div>
    <EditPromptButton entry={entry} onOpen={onEdit} />
  </li>
);

// The editor opens on a click, so it fades in where the row was.
const EDITOR_ENTER = "e-fade-in";

export const PromptList = ({ entries }: { entries: PromptEntry[] }) => {
  const editingId = usePromptEditorStore((s) => s.editingId);
  const open = usePromptEditorStore((s) => s.open);
  const close = usePromptEditorStore((s) => s.close);
  const refs = useSurfacePromptRefs();
  return (
    <InfoList label="Prompts">
      {editingId === NEW_PROMPT_ID ? (
        <li className={EDITOR_ENTER}>
          <PromptEditor current={[]} onClose={close} />
        </li>
      ) : null}
      {entries.map((entry) => {
        const surfaces = surfacesUsing(entry.id, refs);
        return editingId === entry.id ? (
          <li className={EDITOR_ENTER} key={entry.id}>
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
    </InfoList>
  );
};

/** Opens a prompt in the editor on Selection › Prompts, from wherever it is listed. */
export const useOpenPromptEditor = () => {
  const open = usePromptEditorStore((s) => s.open);
  const openPage = useNavigationStore((s) => s.openPage);
  return (id: string) => {
    open(id);
    openPage("selection", "prompts");
  };
};

export const NewPromptButton = () => {
  const openEditor = useOpenPromptEditor();
  return (
    <Button
      onClick={() => openEditor(NEW_PROMPT_ID)}
      size="md"
      variant="surface"
    >
      <DotIcon name="plus" />
      New prompt
    </Button>
  );
};
