import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { type ReactNode, useState } from "react";
import type { PresencePhase } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";

interface ListRowProps {
  /** At the end of the meta line, shown while the pointer moves over the row, on focus, or while a delete awaits its second click. */
  actions?: ReactNode;
  /** Under the meta line, flush: a scrubber, a status. */
  below?: ReactNode;
  /** The row's text, above the meta line. */
  children: ReactNode;
  label?: string;
  /** PlayCapsule, or a LeadGlyph when there is nothing to play. */
  lead: ReactNode;
  meta?: ReactNode;
  /** From usePresence: rows added or removed after the list showed open and close. */
  phase?: PresencePhase;
  trailing?: ReactNode;
}

// The meta line is short, so the actions sit at its end and never cover the text; h-0 keeps them out of the row's height.
const RowActions = ({ children }: { children: ReactNode }) => (
  <div className="pointer-events-none flex h-0 shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out) focus-within:pointer-events-auto focus-within:opacity-100 has-data-[tone=danger]:pointer-events-auto has-data-[tone=danger]:opacity-100 group-data-pointer/row:pointer-events-auto group-data-pointer/row:opacity-100">
    {children}
  </div>
);

// Revealed on pointer movement, not :hover: a row sliding under a still pointer after a delete stays quiet.
const usePointerInRow = () => {
  const [pointerIn, setPointerIn] = useState(false);
  return {
    "data-pointer": pointerIn ? "" : undefined,
    onPointerLeave: () => setPointerIn(false),
    onPointerMove: () => setPointerIn(true),
  };
};

export function ListRow({
  actions,
  below,
  children,
  label,
  lead,
  meta,
  phase = "initial",
  trailing,
}: ListRowProps) {
  const pointer = usePointerInRow();
  return (
    <PresenceItem as="li" label={label} phase={phase}>
      <div
        className="group/row flex items-start gap-3.5 px-6 py-3.5"
        {...pointer}
      >
        <div className="flex w-18 shrink-0">{lead}</div>
        <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
          {children}
          {meta === undefined ? null : (
            <div className="flex flex-col">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">{meta}</div>
                {actions ? <RowActions>{actions}</RowActions> : null}
              </div>
              {below}
            </div>
          )}
        </div>
        {trailing}
      </div>
    </PresenceItem>
  );
}

export function LeadGlyph({
  className,
  glyph,
  label,
}: {
  className?: string;
  glyph: DotGlyphName;
  label?: string;
}) {
  return (
    <span
      className={cn(
        "flex h-7 w-[30px] items-center justify-center text-e-fg-2",
        className
      )}
    >
      <DotIcon label={label} name={glyph} size={13} />
    </span>
  );
}
