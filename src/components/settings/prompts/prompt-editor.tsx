import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { useId, useState } from "react";
import { SurfaceToggles } from "@/components/settings/prompts/surface-chips";
import { usePromptActions } from "@/components/settings/prompts/use-prompt-actions";
import { DotIcon } from "@/components/ui/dot-icon";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import {
  canLeaveSurface,
  type PromptSurface,
} from "@/features/prompts/prompt-surfaces";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";

interface PromptEditorProps {
  /** Surfaces the prompt runs on now. */
  current: readonly PromptSurface[];
  /** Absent for a new prompt. */
  entry?: PromptEntry;
  onClose: () => void;
}

const surfaceNote = (
  picked: readonly PromptSurface[],
  current: readonly PromptSurface[]
) => {
  if (current.some((surface) => !canLeaveSurface(surface))) {
    return "Polish always runs a prompt. To free this one, pick another for Polish.";
  }
  if (picked.includes("chat")) {
    return "In Chat, type / to run it.";
  }
  return null;
};

const DeletePromptButton = ({
  onDelete,
}: {
  onDelete: () => Promise<void>;
}) => {
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  return (
    <Button
      disabled={isRunning}
      onClick={() => runOnSecondClick(onDelete)}
      tone={isAwaitingConfirmation ? "danger" : "neutral"}
      variant="ghost"
    >
      <DotIcon name="trash" />
      {isAwaitingConfirmation ? "Click again to delete" : "Delete prompt"}
    </Button>
  );
};

const FieldKey = ({ children, id }: { children: string; id: string }) => (
  <label className="type-row-desc text-e-fg-3" htmlFor={id}>
    {children}
  </label>
);

const usePromptDraft = ({ current, entry, onClose }: PromptEditorProps) => {
  const actions = usePromptActions();
  const locked = entry?.locked ?? false;
  const [name, setName] = useState(entry?.name ?? "");
  const [instruction, setInstruction] = useState(entry?.instruction ?? "");
  const [picked, setPicked] = useState<PromptSurface[]>([...current]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const draft = { instruction: instruction.trim(), name: name.trim() };
  const isChanged =
    draft.name !== (entry?.name ?? "") ||
    draft.instruction !== (entry?.instruction ?? "") ||
    picked.length !== current.length ||
    picked.some((surface) => !current.includes(surface));
  return {
    canSave:
      draft.name !== "" && draft.instruction !== "" && isChanged && !isSaving,
    error,
    instruction,
    locked,
    name,
    picked,
    remove: async (id: string) => {
      await actions.remove(id);
      onClose();
    },
    save: async () => {
      setIsSaving(true);
      setError(null);
      try {
        await actions.save({ draft, id: entry?.id, locked, picked });
        onClose();
      } catch (saveError) {
        setError(String(saveError));
      } finally {
        setIsSaving(false);
      }
    },
    setInstruction,
    setName,
    setPicked,
  };
};

type PromptDraftState = ReturnType<typeof usePromptDraft>;

const PromptFields = ({ draft }: { draft: PromptDraftState }) => {
  const nameId = useId();
  const instructionId = useId();
  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex w-[180px] flex-col gap-2">
        <FieldKey id={nameId}>Name</FieldKey>
        <Input
          autoFocus={!draft.locked}
          id={nameId}
          onChange={(event) => draft.setName(event.target.value)}
          placeholder="Translate"
          readOnly={draft.locked}
          value={draft.name}
        />
      </div>
      <div className="flex min-w-60 flex-1 flex-col gap-2">
        <FieldKey id={instructionId}>Instruction</FieldKey>
        <Textarea
          className="min-h-[84px]"
          id={instructionId}
          onChange={(event) => draft.setInstruction(event.target.value)}
          placeholder="Translate into French. Keep names, numbers and code as they are."
          readOnly={draft.locked}
          value={draft.instruction}
        />
      </div>
    </div>
  );
};

const SurfacePicks = ({
  current,
  draft,
}: {
  current: readonly PromptSurface[];
  draft: PromptDraftState;
}) => {
  const note = surfaceNote(draft.picked, current);
  return (
    <div className="flex flex-col gap-2">
      <span className="type-row-desc text-e-fg-3">Use it in</span>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-1">
        <SurfaceToggles
          current={current}
          onChange={draft.setPicked}
          picked={draft.picked}
        />
        {note ? <p className="type-row-desc text-e-fg-3">{note}</p> : null}
      </div>
    </div>
  );
};

/** Inline editor: name, instruction, and the surfaces that run the prompt. */
export const PromptEditor = (props: PromptEditorProps) => {
  const { current, entry, onClose } = props;
  const draft = usePromptDraft(props);
  return (
    <fieldset
      aria-label={entry ? `Edit ${entry.name}` : "New prompt"}
      className="flex min-w-0 flex-col gap-4 px-1 pt-3.5 pb-[18px]"
    >
      <PromptFields draft={draft} />
      {draft.locked ? (
        <p className="type-row-desc text-e-fg-3">
          Built-in prompts keep their wording. You can still choose where they
          run.
        </p>
      ) : null}
      <SurfacePicks current={current} draft={draft} />
      {draft.error ? (
        <p className="type-row-desc text-e-rec-text" role="alert">
          {draft.error}
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        {entry && !draft.locked ? (
          <DeletePromptButton onDelete={() => draft.remove(entry.id)} />
        ) : null}
        <span className="flex-1" />
        <Button onClick={onClose} variant="ghost">
          Cancel
        </Button>
        <Button disabled={!draft.canSave} onClick={draft.save} variant="solid">
          <DotIcon name="check" />
          {entry ? "Save" : "Create prompt"}
        </Button>
      </div>
    </fieldset>
  );
};
