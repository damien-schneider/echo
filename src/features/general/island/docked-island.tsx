import { DotIcon } from "@/components/ui/dot-icon";
import type { DockEdge } from "@/features/general/island/island-placement";
import { cn } from "@/lib/utils";

// Right-edge island outline from the design, drawn at its own 40×228; other edges turn it.
const ISLAND_PATH =
  "M40 0c0 11.046-8.954 20-20 20l0 0c-11.046 0-20 8.954-20 20l0 96c0 7.544 4.245 14.446 10.978 17.849l0 0c11.514 5.82 11.759 22.175 0.425 28.337-7.931 4.311-11.441 13.829-8.21 22.257 3.231 8.429 12.205 13.16 20.984 11.066 8.072-1.926 15.823 4.193 15.823 12.491z";

const BODY_TURN = {
  bottom: "absolute top-1/2 left-1/2 -translate-1/2 -rotate-90 -scale-x-100",
  left: "-scale-x-100",
  right: "",
  top: "absolute top-1/2 left-1/2 -translate-1/2 -rotate-90",
} as const satisfies Record<DockEdge, string>;

// Icons stay upright while the body turns; the bottom turn is a mirror, so it undoes itself.
const ICON_TURN = {
  bottom: "-rotate-90 -scale-x-100",
  left: "-scale-x-100",
  right: "",
  top: "rotate-90",
} as const satisfies Record<DockEdge, string>;

// Icon slots along the island, from the design; Dictate's centre is at 65, the gear sits in the round bump.
const GLYPHS = [
  { name: "grip", tone: "text-e-fill-3", y: "top-[20px]" },
  { name: "chat", tone: "text-e-fg-3", y: "top-[90px]" },
  { name: "wand", tone: "text-e-fg-3", y: "top-[126px]" },
  { name: "gear", tone: "text-e-fg-3", y: "top-[185px]" },
] as const;

/** Static drawing of the island docked to one screen edge, Dictate lit. */
export function DockedIsland({ edge }: { edge: DockEdge }) {
  const isHorizontal = edge === "top" || edge === "bottom";
  const icon = ICON_TURN[edge];
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative",
        isHorizontal ? "h-10 w-[228px]" : "h-[228px] w-10"
      )}
    >
      <div className={cn("h-[228px] w-10", BODY_TURN[edge])}>
        <svg
          className="absolute inset-0 size-full fill-e-island drop-shadow-[-6px_0_20px_var(--e-shadow-3)]"
          viewBox="0 0 40 228"
        >
          <title>Island</title>
          <path d={ISLAND_PATH} />
        </svg>
        {/* inset 7 on both sides of the 40-wide body: radius 13 = the island's 20 − 7 */}
        <span className="absolute top-[46px] left-[7px] flex h-[39px] w-[26px] items-center justify-center rounded-[13px] bg-linear-to-b from-e-lit to-e-lit-low text-e-on-lit shadow-[inset_0_-2px_3px_var(--e-inset-1),0_1px_1px_var(--e-shadow-3),0_3px_8px_var(--e-shadow-2),0_0_12px_var(--e-glow-2)]">
          <DotIcon className={icon} name="microphone" size={14} />
        </span>
        {GLYPHS.map((glyph) => (
          <span
            className={cn(
              "absolute left-[7px] flex size-[26px] items-center justify-center",
              glyph.tone,
              glyph.y
            )}
            key={glyph.name}
          >
            <DotIcon className={icon} name={glyph.name} size={14} />
          </span>
        ))}
      </div>
    </div>
  );
}
