import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { DotIcon } from "@echo/ui/dot-icon";
import { useId, useState } from "react";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { InlineError } from "@/features/load-states/inline-error";
import { FieldKey } from "@/features/prompt-editor/field-key";
import { useEditorKeys } from "@/features/prompt-editor/use-editor-keys";
import { StepFields } from "@/features/tools/editor/step-fields";
import { useToolEditorStore } from "@/features/tools/editor/tool-editor-store";
import { useToolForm } from "@/features/tools/editor/use-tool-form";
import { type ToolDraft, takesText } from "@/features/tools/packs/tool-packs";
import { useOwnToolPacks } from "@/features/tools/packs/use-own-tool-packs";
import type { OwnTool } from "@/lib/types";

const WordFields = ({
  onChange,
  tool,
}: {
  onChange: (change: Partial<OwnTool>) => void;
  tool: OwnTool;
}) => {
  const nameId = useId();
  const whenId = useId();
  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex w-[180px] flex-col gap-2">
        <FieldKey htmlFor={nameId}>Name</FieldKey>
        <Input
          autoFocus
          id={nameId}
          onChange={(event) => onChange({ name: event.target.value })}
          placeholder="Start my day"
          value={tool.name}
        />
      </div>
      <div className="flex min-w-60 flex-1 flex-col gap-2">
        <FieldKey htmlFor={whenId}>Use it when</FieldKey>
        <Input
          id={whenId}
          onChange={(event) => onChange({ used_when: event.target.value })}
          placeholder="I start working or ask for my morning apps"
          value={tool.used_when}
        />
      </div>
    </div>
  );
};

interface TryToolProps {
  busy: boolean;
  needsWords: boolean;
  onTry: () => void;
  onWords: (words: string) => void;
  words: string;
}

const TryTool = ({ busy, needsWords, onTry, onWords, words }: TryToolProps) => {
  return (
    <div className="flex items-center gap-2">
      {needsWords ? (
        <Input
          aria-label="Words to try it with"
          className="w-44"
          onChange={(event) => onWords(event.target.value)}
          placeholder="Words to try it with"
          value={words}
        />
      ) : null}
      <Button
        disabled={busy || (needsWords && words.trim() === "")}
        onClick={onTry}
        size="md"
        variant="surface"
      >
        <DotIcon name="play" />
        Try it
      </Button>
    </div>
  );
};

interface ToolEditorProps {
  draft: ToolDraft;
  isNew: boolean;
}

export const ToolEditor = ({ draft, isNew }: ToolEditorProps) => {
  const { packId, tool } = draft;
  const close = useToolEditorStore((s) => s.close);
  const drop = useToolEditorStore((s) => s.drop);
  const { removeTool } = useOwnToolPacks();
  const form = useToolForm(draft);
  const [words, setWords] = useState("");
  const run = () => form.tryWith(words);
  const editor = useEditorKeys({ close, run, save: form.save });
  return (
    <fieldset
      aria-label={isNew ? "New tool" : `Edit ${tool.name}`}
      className="flex min-w-0 flex-col gap-4 px-3 pt-3.5 pb-[18px]"
      ref={editor}
    >
      <WordFields onChange={form.change} tool={tool} />
      <StepFields
        onChange={(steps) => form.change({ steps })}
        steps={tool.steps}
      />
      {form.problem ? (
        <InlineError detail={form.problem.detail}>
          {form.problem.title}
        </InlineError>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {isNew ? (
          <Button
            onClick={() => drop(tool.id, packId)}
            size="md"
            variant="ghost"
          >
            Discard
          </Button>
        ) : (
          <ConfirmButton
            label="Delete tool"
            onConfirm={() => removeTool(draft)}
          />
        )}
        <span className="flex-1" />
        <TryTool
          busy={form.running !== null}
          needsWords={takesText(tool)}
          onTry={run}
          onWords={setWords}
          words={words}
        />
        <Button onClick={close} size="md" variant="ghost">
          Close
        </Button>
        <Button
          aria-keyshortcuts="Meta+S Control+S"
          disabled={form.running !== null}
          onClick={form.save}
          size="md"
          variant="solid"
        >
          <DotIcon name="check" />
          {isNew ? "Create tool" : "Save"}
        </Button>
      </div>
    </fieldset>
  );
};
