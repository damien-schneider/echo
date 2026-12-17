import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";

interface IslandCloseButtonProps {
  glyph?: DotGlyphName;
  label: string;
  onClose: () => void;
  /// Raised stops running work; ghost only puts a message away.
  tone: "ghost" | "raised";
}

export const IslandCloseButton = ({
  glyph = "close",
  label,
  onClose,
  tone,
}: IslandCloseButtonProps) => (
  <Button
    aria-label={label}
    className="echo-island-close shrink-0"
    iconOnly
    onClick={onClose}
    size="sm"
    title={label}
    variant={tone === "raised" ? "surface" : "ghost"}
  >
    <DotIcon name={glyph} />
  </Button>
);

interface IslandLabeledButtonProps {
  disabled?: boolean;
  glyph?: DotGlyphName;
  label: ReactNode;
  name?: string;
  onClick: () => void;
  tone: "ghost" | "lit" | "raised";
}

const VARIANT = {
  ghost: "ghost",
  lit: "solid",
  raised: "surface",
} as const;

export const IslandLabeledButton = ({
  disabled,
  glyph,
  label,
  name,
  onClick,
  tone,
}: IslandLabeledButtonProps) => (
  <Button
    aria-label={name}
    className="echo-island-labeled shrink-0"
    disabled={disabled}
    onClick={onClick}
    size="sm"
    title={name}
    variant={VARIANT[tone]}
  >
    {glyph ? <DotIcon name={glyph} /> : null}
    {label}
  </Button>
);
