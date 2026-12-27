import { InputGroup } from "@ctrl-ui/react/ui/input-group";
import { Textarea } from "@ctrl-ui/react/ui/textarea";
import { lazy, type Ref, Suspense, useId } from "react";
import { FieldKey } from "@/features/prompt-editor/field-key";
import type { CodeFieldHandle } from "@/features/prompt-editor/instruction/code-field";

const PLACEHOLDER =
  "Translate into French. Keep names, numbers and code as they are.";

const CodeField = lazy(async () => ({
  default: (await import("@/features/prompt-editor/instruction/code-field"))
    .CodeField,
}));

/** The same text in the same box while the editor's chunk loads, so nothing below moves. */
const WaitingText = ({ value }: { value: string }) => (
  <div
    aria-hidden="true"
    className="max-h-80 min-h-[82px] overflow-hidden whitespace-pre-wrap break-words px-3.5 py-2"
  >
    {value || <span className="text-e-fg-3">{PLACEHOLDER}</span>}
  </div>
);

interface InstructionFieldProps {
  noteId: string;
  onChange: (value: string) => void;
  readOnly: boolean;
  ref: Ref<CodeFieldHandle>;
  value: string;
}

export const InstructionField = ({
  noteId,
  onChange,
  readOnly,
  ref,
  value,
}: InstructionFieldProps) => {
  const labelId = useId();
  const fieldId = useId();
  if (readOnly) {
    return (
      <>
        <FieldKey htmlFor={fieldId}>Instruction</FieldKey>
        <Textarea
          aria-describedby={noteId}
          className="min-h-[84px]"
          id={fieldId}
          readOnly
          value={value}
        />
      </>
    );
  }
  return (
    <>
      <FieldKey id={labelId}>Instruction</FieldKey>
      <InputGroup className="block h-auto [--cui-field-padding-inline:0px]">
        <div className="type-body-sm">
          <Suspense fallback={<WaitingText value={value} />}>
            <CodeField
              describedBy={noteId}
              labelledBy={labelId}
              onChange={onChange}
              placeholder={PLACEHOLDER}
              ref={ref}
              value={value}
            />
          </Suspense>
        </div>
      </InputGroup>
    </>
  );
};
