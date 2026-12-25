import { m } from "motion/react";
import type { TabId } from "@/features/navigation/navigation";

// Geometry from the design's "Island Shape": a concave shoulder, a straight run that stretches with the tabs, then the bump around the gear.
const SHOULDER_EDGE = "M0 0c11.046 0 20 8.954 20 20s8.954 20 20 20";
const GEAR_BUMP_EDGE =
  "M0 40c7.544 0 14.446-4.245 17.849-10.978c5.82-11.514 22.175-11.759 28.337-0.425c4.311 7.931 13.829 11.441 22.257 8.21c8.429-3.231 13.16-12.205 11.066-20.984c-1.926-8.072 4.193-15.823 12.491-15.823";

function NotchPiece({ edge, width }: { edge: string; width: number }) {
  return (
    <svg
      aria-hidden="true"
      className="h-[43px] shrink-0 overflow-visible"
      viewBox={`0 -2 ${width} 43`}
      width={width}
    >
      <path className="fill-e-island" d={`${edge}V-2H0z`} />
      <path
        className="fill-none stroke-e-edge"
        d={edge}
        strokeLinecap="round"
        transform="translate(0 0.5)"
      />
    </svg>
  );
}

/** The black island the tabs sit in; it glides to the width the open tab needs. */
export function NotchShape({ activeTab }: { activeTab: TabId }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-0.5 flex drop-shadow-[0_1px_1.5px_var(--e-island-shadow-1)]"
    >
      <m.div data-notch-piece layout="position" layoutDependency={activeTab}>
        <NotchPiece edge={SHOULDER_EDGE} width={40} />
      </m.div>
      <m.div
        className="-mx-px h-[42px] flex-1 bg-e-island shadow-[0_1px_0_var(--e-edge)]"
        data-notch-piece
        layout
        layoutDependency={activeTab}
      />
      <m.div data-notch-piece layout="position" layoutDependency={activeTab}>
        <NotchPiece edge={GEAR_BUMP_EDGE} width={92} />
      </m.div>
    </div>
  );
}
