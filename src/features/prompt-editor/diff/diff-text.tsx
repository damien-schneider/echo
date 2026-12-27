import type { DiffPart } from "@/features/prompt-editor/diff/word-diff";
import { wordDiff } from "@/features/prompt-editor/diff/word-diff";

/** Parts have no id of their own: where a part starts is what tells it from its neighbours. */
const withOffsets = (parts: readonly DiffPart[]) => {
  let offset = 0;
  return parts.map((part) => {
    const start = offset;
    offset += part.text.length;
    return { ...part, id: `${part.kind}-${start}` };
  });
};

const Part = ({ kind, text }: DiffPart) => {
  if (kind === "removed") {
    return (
      <del className="text-e-fg-3 line-through decoration-e-fg-3">{text}</del>
    );
  }
  if (kind === "added") {
    return (
      <ins className="rounded-[3px] bg-e-fill-3 font-medium text-e-fg-1 no-underline [del+&]:ml-0.5">
        {text}
      </ins>
    );
  }
  return text;
};

const TEXT_CLASS =
  "type-body-sm cursor-text select-text whitespace-pre-wrap break-words text-e-fg-1";

/** The new text with what changed marked in it; alone when most of it is new. */
export const DiffText = ({
  after,
  before,
}: {
  after: string;
  before: string;
}) => {
  const diff = wordDiff(before, after);
  if (diff.kind === "same") {
    return (
      <p className="type-body-sm text-e-fg-2">
        This prompt changes nothing in your text.
      </p>
    );
  }
  if (diff.kind === "rewritten") {
    return <p className={TEXT_CLASS}>{after}</p>;
  }
  return (
    <p className={TEXT_CLASS}>
      {withOffsets(diff.parts).map(({ id, kind, text }) => (
        <Part key={id} kind={kind} text={text} />
      ))}
    </p>
  );
};
