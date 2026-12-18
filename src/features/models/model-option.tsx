import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import { RowButton } from "@/features/controls/row-button";
import { MonoLabel } from "@/features/settings/mono-label";
import { useHasChanged } from "@/hooks/use-has-changed";
import { RETRY } from "@/lib/copy";

interface ModelOptionProps {
  /** Download, Resume, Retry or Repair; switching models is a click on the option itself. */
  action?: ReactNode;
  children: ReactNode;
  inUse: boolean;
  /** Mono head: "MEDIUM · IN USE". */
  label: string;
  name: string;
  /** Present on a downloaded model that isn't in use: the faded option becomes the button. */
  onSelect?: () => void;
  /** Shown in the action's place while the model downloads or verifies. */
  progress?: ReactNode;
  /** Right of the label: size, or "356 / 574 MB" while it downloads. */
  spec: string;
  tone?: "error" | "status";
}

const TONE_ROLE = { error: "alert", status: "status" } as const;

const textClass = (
  inUse: boolean,
  quiet: boolean,
  tone?: "error" | "status"
) => {
  if (tone === "error") {
    return "type-body-sm text-e-rec-text";
  }
  if (inUse && !tone) {
    return "type-body-lg text-e-fg-1";
  }
  return quiet ? "type-body text-e-fg-1" : "type-body-sm text-e-fg-2";
};

interface OptionHeadProps {
  inUse: boolean;
  label: string;
  lit: boolean;
  spec: string;
}

const OptionHead = ({ inUse, label, lit, spec }: OptionHeadProps) => (
  <span className="flex w-full items-baseline justify-between gap-4">
    <MonoLabel
      className="transition-colors duration-(--e-dur-3) ease-(--e-ease-out)"
      tone={inUse ? "lit" : "muted"}
    >
      {label}
    </MonoLabel>
    <span
      className={cn(
        "type-key shrink-0 uppercase tabular-nums transition-colors duration-(--e-dur-3) ease-(--e-ease-out)",
        lit ? "text-e-fg-1" : "text-e-fg-3"
      )}
    >
      {spec}
    </span>
  </span>
);

// Progress replaces the action; each swap fades in after the first render.
const OptionSlot = ({
  action,
  progress,
}: Pick<ModelOptionProps, "action" | "progress">) => {
  const slot = progress ?? action;
  const slotKind = progress ? "progress" : "action";
  const slotFades = useHasChanged(slot ? slotKind : null);
  return slot ? (
    <div
      className={cn(
        "flex w-[120px] shrink-0 items-center justify-end",
        slotFades && "e-fade-in"
      )}
      key={slotKind}
    >
      {slot}
    </div>
  ) : null;
};

// Inset sideways: the scroll area clips at the column edge, rings included.
const SelectOption = ({
  name,
  onSelect,
}: {
  name: string;
  onSelect: () => void;
}) => (
  <RowButton
    aria-label={`Use ${name}`}
    className="absolute inset-x-1.5 -inset-y-1.5 rounded-2xl"
    onClick={onSelect}
  />
);

export function ModelOption({
  action,
  children,
  inUse,
  label,
  name,
  onSelect,
  progress,
  spec,
  tone,
}: ModelOptionProps) {
  const slot = progress ?? action;
  // Ready but not in use: faded; one element in every state so switching animates.
  const quiet = !(inUse || slot || tone);
  return (
    <article
      aria-label={name}
      className={cn(
        "relative flex flex-col gap-2 px-6 transition-opacity duration-(--e-dur-3) ease-(--e-ease-out)",
        quiet &&
          "opacity-50 has-[>button:focus-visible]:opacity-80 has-[>button:hover]:opacity-80"
      )}
    >
      <OptionHead
        inUse={inUse}
        label={label}
        lit={inUse || Boolean(slot)}
        spec={spec}
      />
      <div className="flex min-h-9 items-center gap-5">
        <p
          className={cn(
            "min-w-0 flex-1 transition-[color,font-size,line-height] duration-(--e-dur-3) ease-(--e-ease-out)",
            textClass(inUse, quiet, tone)
          )}
          role={tone && TONE_ROLE[tone]}
        >
          {children}
        </p>
        <OptionSlot action={action} progress={progress} />
      </div>
      {onSelect ? <SelectOption name={name} onSelect={onSelect} /> : null}
    </article>
  );
}

const MODEL_ACTIONS = {
  download: { glyph: "download", label: "Download" },
  repair: { glyph: "redo", label: "Repair" },
  resume: { glyph: "download", label: "Resume" },
  retry: { glyph: "redo", label: RETRY },
  use: { glyph: "check", label: "Use" },
} as const satisfies Record<string, { glyph: DotGlyphName; label: string }>;

export type ModelActionKind = keyof typeof MODEL_ACTIONS;

interface ModelActionProps {
  disabled?: boolean;
  kind: ModelActionKind;
  /** The model's name, for the button's accessible name ("Resume Large"). */
  name: string;
  onClick: () => void;
}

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
