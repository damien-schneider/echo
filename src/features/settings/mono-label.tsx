import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

const TONE_CLASSES = {
  lit: "text-e-fg-1",
  muted: "text-e-fg-2",
  faint: "text-e-fg-3",
} as const;

const SIZE_CLASSES = {
  md: "type-micro",
  sm: "type-caption",
} as const;

interface MonoLabelProps {
  children: ReactNode;
  className?: string;
  size?: keyof typeof SIZE_CLASSES;
  tone?: keyof typeof TONE_CLASSES;
}

export function MonoLabel({
  children,
  className,
  size = "md",
  tone = "muted",
}: MonoLabelProps) {
  return (
    <span className={cn(SIZE_CLASSES[size], TONE_CLASSES[tone], className)}>
      {children}
    </span>
  );
}
