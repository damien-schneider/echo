import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import { PromptEditor } from "@/components/settings/prompts/prompt-editor";
import {
  SurfaceDots,
  SurfaceDotsSkeleton,
} from "@/components/settings/prompts/surface-chips";
import { useSurfacePromptRefs } from "@/components/settings/prompts/use-prompt-actions";
import { IconAction } from "@/features/controls/icon-action";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { SkeletonLine } from "@/features/load-states/skeleton";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  NEW_PROMPT_ID,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import { surfacesUsing } from "@/features/prompts/prompt-surfaces";
import {
  INFO_LIST_CLASS,
  INFO_ROW_CLASS,
  InfoList,
} from "@/features/settings/setting-row";

export const EditPromptButton = ({
  entry,
  onOpen,
}: {
  entry: PromptEntry;
  onOpen: (id: string) => void;
}) => (
  <IconAction
    glyph={entry.locked ? "lock" : "pencil"}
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
  <div
    className={cn(
      "hover-fill relative flex gap-3.5 rounded-(--radius-panel)",
      INFO_ROW_CLASS
    )}
  >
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
      <p className="type-section-desc line-clamp-2 text-e-fg-3 leading-normal">
        {entry.instruction}
      </p>
      <SurfaceDots surfaces={surfaces} />
    </div>
    <div className="relative z-1">
      <EditPromptButton entry={entry} onOpen={onEdit} />
    </div>
  </div>
);

// The default library: Correct, Natural, Clear and Translate, each described in two lines.
const LOADING_PROMPTS = ["correct", "natural", "clear", "translate"] as const;

/** Prompt rows at their real height while the library loads, so the sections below never move. */
export const PromptListSkeleton = () => {
  const refs = useSurfacePromptRefs();
  return (
    <>
      <p className="sr-only" role="status">
        Loading prompts…
      </p>
      <ul aria-hidden="true" className={INFO_LIST_CLASS}>
        {LOADING_PROMPTS.map((id) => (
          <li className={cn("flex gap-3.5", INFO_ROW_CLASS)} key={id}>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <SkeletonLine bar="h-2.5 w-24" type="type-row-label" />
              <span className="flex flex-col">
                <SkeletonLine
                  bar="h-2 w-[88%]"
                  type="type-section-desc leading-normal"
                />
                <SkeletonLine
                  bar="h-2 w-[56%]"
                  type="type-section-desc leading-normal"
                />
              </span>
              {surfacesUsing(id, refs).length > 0 ? (
                <SurfaceDotsSkeleton />
              ) : null}
            </div>
            <span className="size-7 shrink-0" />
          </li>
        ))}
      </ul>
    </>
  );
};

// Row and editor open and close together with one easing, so the slot's height glides from one to the other.
const SWAP_PANE =
  "grid transition-[grid-template-rows,opacity] duration-(--e-dur-2) ease-(--e-ease-out)";

const SwapPane = ({
  children,
  entering = false,
  open,
}: {
  children: ReactNode;
  entering?: boolean;
  open: boolean;
}) => (
  <div
    className={cn(
      SWAP_PANE,
      open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
      entering && "starting:grid-rows-[0fr] starting:opacity-0"
    )}
    inert={!open}
  >
    {/* the bleed keeps focus rings whole inside the clip */}
    <div className="-m-2 min-h-0 overflow-hidden p-2">{children}</div>
  </div>
);

interface PromptSlotProps extends PromptRowProps {
  isEditing: boolean;
  onClose: () => void;
}

/** The editor opens in the row's place and stays mounted while it closes. */
const PromptSlot = ({ isEditing, onClose, ...row }: PromptSlotProps) => {
  const editor = usePresence(isEditing ? [row.entry.id] : [], (id) => id);
  return (
    <li>
      <SwapPane open={!isEditing}>
        <PromptRow {...row} />
      </SwapPane>
      {editor.map(({ key, phase }) => (
        <SwapPane
          entering={phase === "added"}
          key={key}
          open={phase !== "exiting"}
        >
          <PromptEditor
            current={row.surfaces}
            entry={row.entry}
            onClose={onClose}
          />
        </SwapPane>
      ))}
    </li>
  );
};

export const PromptList = ({ entries }: { entries: PromptEntry[] }) => {
  const editingId = usePromptEditorStore((s) => s.editingId);
  const open = usePromptEditorStore((s) => s.open);
  const close = usePromptEditorStore((s) => s.close);
  const refs = useSurfacePromptRefs();
  const newEditor = usePresence(
    editingId === NEW_PROMPT_ID ? [NEW_PROMPT_ID] : [],
    (id) => id
  );
  return (
    <InfoList label="Prompts">
      {newEditor.map(({ key, phase }) => (
        <PresenceItem as="li" key={key} phase={phase}>
          <PromptEditor current={[]} onClose={close} />
        </PresenceItem>
      ))}
      {entries.map((entry) => (
        <PromptSlot
          entry={entry}
          isEditing={editingId === entry.id}
          key={entry.id}
          onClose={close}
          onEdit={open}
          surfaces={surfacesUsing(entry.id, refs)}
        />
      ))}
    </InfoList>
  );
};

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
