import { domMax, LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const GLIDE = { bounce: 0, duration: 0.3, type: "spring" } as const;

/** One spring for the island and its tabs, so they move as a single object. */
export function NotchMotion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domMax} strict={true}>
      <MotionConfig reducedMotion="user" transition={GLIDE}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}
