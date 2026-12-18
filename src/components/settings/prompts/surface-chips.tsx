import { cn } from "@ctrl-ui/react/lib/cn";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { SkeletonBar } from "@/features/load-states/skeleton";
import {
  canLeaveSurface,
  PROMPT_SURFACE_IDS,
  PROMPT_SURFACES,
  type PromptSurface,
} from "@/features/prompts/prompt-surfaces";

const ChipLabel = ({ isOn, label }: { isOn: boolean; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span
      className={cn(
        "size-[5px] rounded-full",
        isOn ? "bg-e-lit shadow-[0_0_6px_var(--e-glow-2)]" : "bg-e-fill-3"
      )}
    />
    <span className={cn("type-key", isOn ? "text-e-fg-1" : "text-e-fg-3")}>
      {label}
    </span>
  </span>
);

export const SurfaceDots = ({
  surfaces,
}: {
  surfaces: readonly PromptSurface[];
}) => (
  <ul aria-label="Used in" className="flex flex-wrap gap-x-3.5 gap-y-1">
    {surfaces.length === 0 ? (
      <li>
        <ChipLabel isOn={false} label="Not used yet" />
      </li>
    ) : (
      surfaces.map((surface) => (
        <li key={surface}>
          <ChipLabel isOn label={PROMPT_SURFACES[surface].title} />
        </li>
      ))
    )}
  </ul>
);

/** SurfaceDots while prompts load: the same list and line, so it takes the same height. */
export const SurfaceDotsSkeleton = () => (
  <ul aria-hidden="true" className="flex flex-wrap gap-x-3.5 gap-y-1">
    <li>
      <SkeletonBar className="inline-block h-1.5 w-20 align-middle" />
    </li>
  </ul>
);

interface SurfaceTogglesProps {
  /** Polish cannot be left without a prompt. */
  current: readonly PromptSurface[];
  onChange: (picked: PromptSurface[]) => void;
  picked: readonly PromptSurface[];
}

export const SurfaceToggles = ({
  current,
  onChange,
  picked,
}: SurfaceTogglesProps) => (
  <div className="flex flex-wrap items-center gap-[18px]">
    {PROMPT_SURFACE_IDS.map((surface) => {
      const isOn = picked.includes(surface);
      const isLocked =
        isOn && current.includes(surface) && !canLeaveSurface(surface);
      return (
        <Toggle
          aria-label={PROMPT_SURFACES[surface].title}
          className="-mx-1.5 [--cui-button-active-background:transparent] [--cui-button-active-hover-background:var(--e-fill-1)] [--cui-button-padding-inline:6px]"
          disabled={isLocked}
          key={surface}
          onPressedChange={(pressed) =>
            onChange(
              PROMPT_SURFACE_IDS.filter((id) =>
                id === surface ? pressed : picked.includes(id)
              )
            )
          }
          pressed={isOn}
          size="xs"
          variant="ghost"
        >
          <ChipLabel isOn={isOn} label={PROMPT_SURFACES[surface].title} />
        </Toggle>
      );
    })}
  </div>
);
