import type { ReactNode } from "react";
import { MonoLabel } from "@/features/settings/mono-label";
import { cn } from "@/lib/utils";

const EMPHASIS_CLASSES = {
  active: "",
  near: "opacity-50",
  far: "opacity-[0.22]",
} as const;

export type ExampleEmphasis = keyof typeof EMPHASIS_CLASSES;

interface ExampleTextProps {
  children: ReactNode;
  className?: string;
  /** active: the option in use; near / far: dimmed by distance from it. */
  emphasis?: ExampleEmphasis;
  label: ReactNode;
}

/** Labelled sample of text, as in Dictate › Clean up ("CORRECT", "NATURAL · IN USE"). */
export function ExampleText({
  label,
  children,
  emphasis = "near",
  className,
}: ExampleTextProps) {
  const isActive = emphasis === "active";
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 px-6 transition-opacity duration-(--e-dur-3) ease-(--e-ease-out)",
        EMPHASIS_CLASSES[emphasis],
        className
      )}
    >
      <MonoLabel
        className="transition-colors duration-(--e-dur-3) ease-(--e-ease-out)"
        tone={isActive ? "lit" : "muted"}
      >
        {label}
      </MonoLabel>
      <p
        className={cn(
          "text-e-fg-1 transition-[font-size,line-height] duration-(--e-dur-3) ease-(--e-ease-out)",
          isActive ? "type-body-lg" : "type-body"
        )}
      >
        {children}
      </p>
    </div>
  );
}
