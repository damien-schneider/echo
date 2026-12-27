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
import { ConfirmButton } from "@/features/controls/confirm-button";
import { IconAction } from "@/features/controls/icon-action";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { SkeletonLine } from "@/features/load-states/skeleton";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { usePromptDraft } from "@/features/prompt-editor/drafts/use-prompt-form";
import {
  NEW_PROMPT_ID,
  useFocusReturn,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import {
  type PromptSurface,
  surfacesUsing,
} from "@/features/prompts/prompt-surfaces";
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
  /** Started and not created yet: the entry holds what is typed so far. */
  isNew?: boolean;
  surfaces: readonly PromptSurface[];
}

const PromptRow = ({ entry, isNew = false, surfaces }: PromptRowProps) => {
  const open = usePromptEditorStore((s) => s.open);
  const giveFocus = usePromptEditorStore((s) => s.giveFocus);
  const { drop, isChanged } = usePromptDraft({
    current: surfaces,
    entry: isNew ? undefined : entry,
  });
  const nameButton = useFocusReturn(entry.id);
  return (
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
            onClick={() => open(entry.id)}
            ref={nameButton}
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
      <div className="relative z-1 flex items-start gap-1">
        {isChanged ? (
          <>
            <span className="type-row-desc self-start py-1.5 text-e-fg-2">
              {isNew ? "Not created yet" : "Unsaved changes"}
            </span>
            <ConfirmButton
              label="Discard"
              onConfirm={() => {
                drop();
                giveFocus(entry.id);
                return Promise.resolve();
              }}
              size="sm"
              subject={entry.name}
            />
          </>
        ) : null}
        <EditPromptButton entry={entry} onOpen={open} />
      </div>
    </div>
  );
};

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

/** The editor opens in the row's place and stays mounted while it closes. */
const PromptSlot = ({
  isEditing,
  ...prompt
}: PromptRowProps & { isEditing: boolean }) => {
  const editor = usePresence(isEditing ? ["editor"] : [], (id) => id);
  return (
    <>
      <SwapPane open={!isEditing}>
        <PromptRow {...prompt} />
      </SwapPane>
      {editor.map(({ key, phase }) => (
        <SwapPane
          entering={phase === "added"}
          key={key}
          open={phase !== "exiting"}
        >
          <PromptEditor
            current={prompt.surfaces}
            entry={prompt.isNew ? undefined : prompt.entry}
          />
        </SwapPane>
      ))}
    </>
  );
};

/** There while it is being written, and after that as long as it holds text nobody created or discarded. */
const NewPromptSlot = () => {
  const isEditing = usePromptEditorStore((s) => s.editingId === NEW_PROMPT_ID);
  const { draft, isChanged } = usePromptDraft({ current: [] });
  const started: PromptEntry = {
    id: NEW_PROMPT_ID,
    instruction: draft.instruction,
    locked: false,
    name: draft.name.trim() || "New prompt",
  };
  return usePresence(
    isEditing || isChanged ? [started] : [],
    (entry) => entry.id
  ).map(({ item, key, phase }) => (
    <PresenceItem as="li" key={key} phase={phase}>
      <PromptSlot entry={item} isEditing={isEditing} isNew surfaces={[]} />
    </PresenceItem>
  ));
};

export const PromptList = ({ entries }: { entries: PromptEntry[] }) => {
  const editingId = usePromptEditorStore((s) => s.editingId);
  const refs = useSurfacePromptRefs();
  return (
    <InfoList label="Prompts">
      <NewPromptSlot />
      {entries.map((entry) => (
        <li key={entry.id}>
          <PromptSlot
            entry={entry}
            isEditing={editingId === entry.id}
            surfaces={surfacesUsing(entry.id, refs)}
          />
        </li>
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
  const { isChanged } = usePromptDraft({ current: [] });
  const button = useFocusReturn(isChanged ? null : NEW_PROMPT_ID);
  return (
    <Button
      onClick={() => openEditor(NEW_PROMPT_ID)}
      ref={button}
      size="md"
      variant="surface"
    >
      <DotIcon name="plus" />
      New prompt
    </Button>
  );
};
