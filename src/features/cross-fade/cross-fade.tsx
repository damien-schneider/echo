import { cn } from "@ctrl-ui/react/lib/cn";
import { type ReactNode, useRef } from "react";
import { leaveExitCopy } from "@/features/cross-fade/exit-copy";
import { useHasChanged } from "@/hooks/use-has-changed";

interface CrossFadeProps {
  children: ReactNode;
  /** Lays out the wrapper in its parent. */
  className?: string;
  /** Lays out the swapped content inside the wrapper. */
  contentClassName?: string;
  /** A new key swaps the content: the old one fades out (--e-dur-2) over the new one fading in. */
  swapKey: string;
}

/** Page-level swaps (tabs, sub-pages, startup → app): an exit and an enter, never a blank frame. */
export function CrossFade({
  children,
  className,
  contentClassName,
  swapKey,
}: CrossFadeProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const fades = useHasChanged(swapKey);
  const leaveCopyOnRemoval = (page: HTMLDivElement) => () => {
    if (layerRef.current) {
      leaveExitCopy(page, layerRef.current);
    }
  };
  return (
    <div className={cn("relative flex flex-col", className)}>
      <div
        className={cn("flex flex-col", contentClassName, fades && "e-fade-in")}
        key={swapKey}
        ref={leaveCopyOnRemoval}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        ref={layerRef}
      />
    </div>
  );
}
