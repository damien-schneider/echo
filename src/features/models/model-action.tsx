import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { RETRY } from "@/lib/copy";

const MODEL_ACTIONS = {
  download: { glyph: "download", label: "Download" },
  repair: { glyph: "redo", label: "Repair" },
  resume: { glyph: "download", label: "Resume" },
  retry: { glyph: "redo", label: RETRY },
} as const satisfies Record<string, { glyph: DotGlyphName; label: string }>;

export type ModelActionKind = keyof typeof MODEL_ACTIONS;

interface ModelActionProps {
  disabled?: boolean;
  kind: ModelActionKind;
  /** The model's name, for the button's accessible name ("Resume Large"). */
  name: string;
  onClick: () => void;
}

/** What a model needs before it can be picked; picking it is a click on its row. */
export function ModelAction({
  disabled,
  kind,
  name,
  onClick,
}: ModelActionProps) {
  const { glyph, label } = MODEL_ACTIONS[kind];
  return (
    <Button
      aria-label={`${label} ${name}`}
      disabled={disabled}
      onClick={onClick}
      size="md"
      variant="surface"
    >
      <DotIcon name={glyph} />
      {label}
    </Button>
  );
}
