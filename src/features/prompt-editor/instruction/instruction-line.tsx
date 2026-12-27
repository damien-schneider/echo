import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import {
  PROMPT_TEMPLATES,
  type PromptTemplate,
} from "@/features/prompt-editor/templates/prompt-templates";
import { unknownVariableNote } from "@/features/prompt-editor/variables/prompt-variables";

const Templates = ({
  onPick,
}: {
  onPick: (template: PromptTemplate) => void;
}) => (
  <fieldset className="flex min-w-0 flex-wrap items-center gap-x-0.5">
    <legend className="type-row-desc float-left mr-1.5 text-e-fg-3">
      Start from
    </legend>
    {PROMPT_TEMPLATES.map((template) => (
      <Button
        key={template.name}
        onClick={() => onPick(template)}
        size="sm"
        variant="ghost"
      >
        {template.name}
      </Button>
    ))}
  </fieldset>
);

interface InstructionLineProps {
  instruction: string;
  locked: boolean;
  noteId: string;
  onAddVariable: () => void;
  /** Absent once the prompt exists. */
  onPickTemplate?: (template: PromptTemplate) => void;
}

/** One line under the field: what is wrong with the text, or what can still go in it. */
export const InstructionLine = ({
  instruction,
  locked,
  noteId,
  onAddVariable,
  onPickTemplate,
}: InstructionLineProps) => {
  const note = locked
    ? "Built-in prompts keep their wording. Duplicate this one to write your own."
    : unknownVariableNote(instruction);
  const offersTemplates = onPickTemplate && instruction.trim() === "";
  return (
    <div className="flex min-h-9 min-w-0 flex-1 items-center">
      <p
        className="type-row-desc text-pretty text-e-fg-2"
        id={noteId}
        role="status"
      >
        {note}
      </p>
      {note === null && offersTemplates ? (
        <Templates onPick={onPickTemplate} />
      ) : null}
      {note === null && !offersTemplates ? (
        <Button
          className="-ml-2.5"
          onClick={onAddVariable}
          size="sm"
          variant="ghost"
        >
          <DotIcon name="plus" />
          Variable
        </Button>
      ) : null}
    </div>
  );
};
