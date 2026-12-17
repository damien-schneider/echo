import type { ReactNode } from "react";
import { MonoLabel } from "@/features/settings/mono-label";
import { cn } from "@/lib/utils";

interface ModelOptionProps {
  /** Button on the right of the text: Download, Resume. */
  action?: ReactNode;
  children: ReactNode;
  /** The model in use reads large and lit; the others step back. */
  inUse: boolean;
  label: string;
  /** Picks this model; the whole option becomes the button. */
  onSelect?: () => void;
  /** Download progress line under the text. */
  progress?: ReactNode;
  /** Right of the label: size, or downloaded / total. */
  spec: string;
}

/** One model as a labelled example block (Dictate › Transcribe "SMALL", "MEDIUM · IN USE"). */
export function ModelOption({
  action,
  children,
  inUse,
  label,
  onSelect,
  progress,
  spec,
}: ModelOptionProps) {
  const head = (
    <span className="flex w-full items-baseline justify-between gap-4">
      <MonoLabel tone={inUse ? "lit" : "muted"}>{label}</MonoLabel>
      <span
        className={cn(
          "font-mono text-[10.5px] tabular-nums",
          inUse || action ? "text-e-fg-1" : "text-e-fg-3"
        )}
      >
        {spec}
      </span>
    </span>
  );
  const text = (
    <span
      className={cn(
        "min-w-0 flex-1 text-left",
        inUse ? "type-body-lg text-e-fg-1" : "type-body text-e-fg-1",
        action && "text-[14px] text-e-fg-2"
      )}
    >
      {children}
    </span>
  );
  if (onSelect) {
    return (
      <button
        className="flex flex-col gap-1.5 rounded-2xl px-6 text-left opacity-50 outline-none transition-opacity hover:opacity-80 focus-visible:opacity-80 focus-visible:ring-2 focus-visible:ring-e-edge-strong"
        onClick={onSelect}
        type="button"
      >
        {head}
        {text}
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-2 px-6">
      {head}
      <div className="flex items-center gap-5">
        {text}
        {action}
      </div>
      {progress}
    </div>
  );
}
