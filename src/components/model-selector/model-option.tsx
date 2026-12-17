import type { ReactNode } from "react";
import { MonoLabel } from "@/features/settings/mono-label";
import { cn } from "@/lib/utils";

interface ModelOptionProps {
  /** Button on the right of the text: Download, Resume, Use. */
  action?: ReactNode;
  children: ReactNode;
  /** The model in use reads large and lit; the others step back. */
  inUse: boolean;
  /** Mono head: "MEDIUM · IN USE". */
  label: string;
  /** The option's accessible name: the model's name. */
  name: string;
  /** Picks this model; the whole option becomes the button. */
  onSelect?: () => void;
  /** Progress line under the text. */
  progress?: ReactNode;
  /** Right of the label: size, or downloaded / total. */
  spec: string;
  /** "status" for live text (downloading, verifying), "error" for a failure. */
  tone?: "error" | "status";
}

/** One model as a labelled example block (Dictate › Transcribe, Selection › Model). */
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
  const head = (
    <span className="flex w-full items-baseline justify-between gap-4">
      <MonoLabel tone={inUse ? "lit" : "muted"}>{label}</MonoLabel>
      <span
        className={cn(
          "font-mono text-[10.5px] uppercase tabular-nums",
          inUse || action ? "text-e-fg-1" : "text-e-fg-3"
        )}
      >
        {spec}
      </span>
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
        <span className="type-body text-e-fg-1">{children}</span>
      </button>
    );
  }
  return (
    <article aria-label={name} className="flex flex-col gap-2 px-6">
      {head}
      <div className="flex min-h-9 items-center gap-5">
        <p
          className={cn(
            "min-w-0 flex-1",
            inUse && !tone
              ? "type-body-lg text-e-fg-1"
              : "type-body text-[14px] text-e-fg-2",
            tone === "error" && "text-e-rec-text"
          )}
          role={tone ? "status" : undefined}
        >
          {children}
        </p>
        {action}
      </div>
      {progress}
    </article>
  );
}
