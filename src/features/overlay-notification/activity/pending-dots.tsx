import { cn } from "@/lib/utils";

interface PendingDotsProps {
  className?: string;
}

/// Three dots fading left to right — the island's word for "not yet"; the words beside them say what.
export const PendingDots = ({ className }: PendingDotsProps) => (
  <span
    aria-hidden="true"
    className={cn("echo-pending-dots flex items-center gap-[5px]", className)}
  >
    <span className="size-[5px] rounded-full bg-e-fg-1 opacity-90" />
    <span className="size-[5px] rounded-full bg-e-fg-1 opacity-55" />
    <span className="size-[5px] rounded-full bg-e-fg-1 opacity-25" />
  </span>
);
