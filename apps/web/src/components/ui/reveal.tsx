import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  isShown: boolean;
}

// Opens and closes its row's height, so content below glides instead of jumping. Clips only while moving, so shadows and focus rings show at rest.
export function Reveal({ children, isShown }: RevealProps) {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity,visibility] duration-(--e-dur-3)",
        isShown
          ? "visible grid-rows-[1fr] opacity-100 ease-(--e-ease-out)"
          : "invisible grid-rows-[0fr] opacity-0 ease-(--e-ease-in)"
      )}
      inert={!isShown}
    >
      <div
        className={cn(
          "min-h-0",
          isShown
            ? "overflow-visible [transition:overflow_0s_var(--e-dur-3)_allow-discrete]"
            : "overflow-hidden"
        )}
      >
        {children}
      </div>
    </div>
  );
}
