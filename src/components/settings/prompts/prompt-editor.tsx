import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { DotIcon } from "@echo/ui/dot-icon";
import { useId, useRef } from "react";
import { SurfaceToggles } from "@/components/settings/prompts/surface-chips";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { InlineError } from "@/features/load-states/inline-error";
import type { PromptContent } from "@/features/prompt-editor/drafts/prompt-drafts";
import {
  type PromptForm,
  type PromptFormOptions,
  SAVE_FAILED,
  usePromptForm,
} from "@/features/prompt-editor/drafts/use-prompt-form";
import { FieldKey } from "@/features/prompt-editor/field-key";
import type { CodeFieldHandle } from "@/features/prompt-editor/instruction/code-field";
import { InstructionField } from "@/features/prompt-editor/instruction/instruction-field";
import { InstructionLine } from "@/features/prompt-editor/instruction/instruction-line";
import type { PromptTemplate } from "@/features/prompt-editor/templates/prompt-templates";
import { TryButton } from "@/features/prompt-editor/try-it/try-button";
import { TryPanel } from "@/features/prompt-editor/try-it/try-panel";
import {
  type PromptTry,
  usePromptTry,
} from "@/features/prompt-editor/try-it/use-prompt-try";
import { useEditorKeys } from "@/features/prompt-editor/use-editor-keys";
import {
  canLeaveSurface,
  type PromptSurface,
} from "@/features/prompts/prompt-surfaces";

const surfaceNote = (
  { picked }: PromptContent,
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

const NameField = ({ form }: { form: PromptForm }) => {
  const nameId = useId();
  return (
    <div className="flex w-[180px] flex-col gap-2">
      <FieldKey htmlFor={nameId}>Name</FieldKey>
      <Input
        autoFocus
        id={nameId}
        onChange={(event) => form.edit({ name: event.target.value })}
        placeholder="Translate"
        readOnly={form.locked}
        value={form.draft.name}
      />
    </div>
  );
};

/** A try opens under the words it runs, so changing them and seeing the change is one place. */
const TryDrawer = ({ attempt }: { attempt: PromptTry }) =>
  usePresence(attempt.isOpen ? ["try"] : [], (id) => id).map(
    ({ key, phase }) => (
      <PresenceItem key={key} phase={phase}>
        <TryPanel attempt={attempt} />
      </PresenceItem>
    )
  );

interface InstructionProps {
  attempt: PromptTry;
  form: PromptForm;
  isNew: boolean;
}

const Instruction = ({ attempt, form, isNew }: InstructionProps) => {
  const noteId = useId();
  const field = useRef<CodeFieldHandle>(null);
  const startFrom = ({ instruction, name }: PromptTemplate) => {
    form.edit({ instruction, name: form.draft.name.trim() || name });
    field.current?.focus();
  };
  return (
    <div className="flex min-w-60 flex-1 flex-col gap-2">
      <InstructionField
        noteId={noteId}
        onChange={(instruction) => form.edit({ instruction })}
        readOnly={form.locked}
        ref={field}
        value={form.draft.instruction}
      />
      <div className="flex items-center gap-3">
        <InstructionLine
          instruction={form.draft.instruction}
          locked={form.locked}
          noteId={noteId}
          onAddVariable={() => field.current?.addVariable()}
          onPickTemplate={isNew ? startFrom : undefined}
        />
        <TryButton attempt={attempt} />
      </div>
      <TryDrawer attempt={attempt} />
    </div>
  );
};

const SurfacePicks = ({
  current,
  form,
}: {
  current: readonly PromptSurface[];
  form: PromptForm;
}) => {
  const note = surfaceNote(form.draft, current);
  return (
    <div className="flex flex-col gap-2">
      <span className="type-row-desc text-e-fg-3">Use it in</span>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-1">
        <SurfaceToggles
          current={current}
          onChange={(picked) => form.edit({ picked })}
          picked={form.draft.picked}
        />
        {note ? <p className="type-row-desc text-e-fg-3">{note}</p> : null}
      </div>
    </div>
  );
};

const Actions = ({ form, isNew }: { form: PromptForm; isNew: boolean }) => (
  <div className="flex items-center gap-2">
    {isNew || form.locked ? null : (
      <ConfirmButton label="Delete prompt" onConfirm={form.remove} />
    )}
    {isNew ? null : (
      <Button
        disabled={!form.canDuplicate}
        onClick={form.duplicate}
        size="md"
        variant="ghost"
      >
        <DotIcon name="copy" />
        Duplicate
      </Button>
    )}
    <span className="flex-1" />
    <Button onClick={form.close} size="md" variant="ghost">
      Close
    </Button>
    <Button
      aria-keyshortcuts="Meta+S Control+S"
      disabled={!form.canSave}
      onClick={form.save}
      size="md"
      variant="solid"
    >
      <DotIcon name="check" />
      {isNew ? "Create prompt" : "Save"}
    </Button>
  </div>
);

export const PromptEditor = (props: PromptFormOptions) => {
  const { current, entry } = props;
  const form = usePromptForm(props);
  const attempt = usePromptTry({
    draft: form.draft,
    locked: form.locked,
    promptId: form.id,
  });
  const isNew = entry === undefined;
  const editor = useEditorKeys({
    close: form.close,
    run: attempt.run,
    save: form.save,
  });
  return (
    <fieldset
      aria-label={isNew ? "New prompt" : `Edit ${entry.name}`}
      className="flex min-w-0 flex-col gap-4 px-3 pt-3.5 pb-[18px]"
      ref={editor}
    >
      <div className="flex flex-wrap gap-3">
        <NameField form={form} />
        <Instruction attempt={attempt} form={form} isNew={isNew} />
      </div>
      <SurfacePicks current={current} form={form} />
      {form.error ? (
        <InlineError detail={form.error.detail}>{SAVE_FAILED}</InlineError>
      ) : null}
      <Actions form={form} isNew={isNew} />
    </fieldset>
  );
};
