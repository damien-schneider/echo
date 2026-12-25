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
  /** DotPlayButton, or a LeadGlyph when there is nothing to play. */
  lead: ReactNode;
  meta?: ReactNode;
  /** For rows that open something: a click anywhere but on their own controls runs it. */
  onOpen?: () => void;
  /** Id of the button `onOpen` adds around the title, to hand focus back to the row. */
  openId?: string;
  /** From usePresence: rows added or removed after the list showed open and close. */
  phase?: PresencePhase;
  trailing?: ReactNode;
}

// The meta line is short, so the actions sit at its end and never cover the text; h-0 keeps them out of the row's height.
const RowActions = ({ children }: { children: ReactNode }) => (
  <div className="pointer-events-none relative z-1 flex h-0 shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out) focus-within:pointer-events-auto focus-within:opacity-100 has-data-[tone=danger]:pointer-events-auto has-data-[tone=danger]:opacity-100 group-data-pointer/row:pointer-events-auto group-data-pointer/row:opacity-100">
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

type RowTitleProps = Pick<ListRowProps, "children" | "onOpen" | "openId">;

const RowTitle = ({ children, onOpen, openId }: RowTitleProps) =>
  onOpen ? (
    <button className="row-target" id={openId} onClick={onOpen} type="button">
      {children}
    </button>
  ) : (
    children
  );

export function ListRow({
  actions,
  below,
  children,
  label,
  lead,
  meta,
  onOpen,
  openId,
  phase = "initial",
  trailing,
}: ListRowProps) {
  const pointer = usePointerInRow();
  // px-3 sits on the item, outside the presence clip, so the clip never cuts the fill or the ring.
  return (
    <PresenceItem as="li" className="px-3" label={label} phase={phase}>
      <div
        className="group/row hover-fill relative flex items-start gap-3.5 rounded-(--radius-panel) px-3 py-3"
        {...pointer}
      >
        <div className="relative z-1 w-9 shrink-0">{lead}</div>
        <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
          <RowTitle onOpen={onOpen} openId={openId}>
            {children}
          </RowTitle>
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
        {trailing ? (
          <div className="relative z-1 shrink-0">{trailing}</div>
        ) : null}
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
        "flex size-9 items-center justify-center text-e-fg-2",
        className
      )}
    >
      <DotIcon label={label} name={glyph} size={13} />
    </span>
  );
}
