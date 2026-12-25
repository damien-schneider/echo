import { cn } from "@ctrl-ui/react/lib/cn";

/** A placeholder bar that pulses while what it stands in for loads. */
export function SkeletonBar({ className }: { className: string }) {
  return (
    <span
      className={cn(
        "block rounded-full bg-e-fill-2 motion-safe:animate-pulse",
        className
      )}
    />
  );
}

interface SkeletonLineProps {
  /** Bar size, e.g. "h-2.5 w-28". */
  bar: string;
  /** The type utility of the text it stands in for: the line keeps that text's height. */
  type: string;
}

/** One line of text, not loaded yet, at the height the text will take. */
export function SkeletonLine({ bar, type }: SkeletonLineProps) {
  return (
    <span className={cn("flex h-[1lh] items-center", type)}>
      <SkeletonBar className={bar} />
    </span>
  );
}
