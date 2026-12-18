import type { ReactNode } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import type { PresencePhase } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { cn } from "@/lib/utils";

interface ListRowProps {
  /** Shown on hover, focus or while a delete awaits its second click, over the end of the first line. */
  actions?: ReactNode;
  /** Title or text, then the MetaLine and anything below it. */
  children: ReactNode;
  /** Accessible name of the row. */
  label?: string;
  /** PlayCapsule, or a LeadGlyph when there is nothing to play. */
  lead: ReactNode;
  /** From usePresence: rows added or removed after the list showed open and close. */
  phase?: PresencePhase;
  /** Always-visible control at the row's end, e.g. Transcribe. */
  trailing?: ReactNode;
}

/** One entry of History, Files or Meetings: lead, text, meta, hover actions. */
export function ListRow({
  actions,
  children,
  label,
  lead,
  phase = "initial",
  trailing,
}: ListRowProps) {
  return (
    <PresenceItem as="li" label={label} phase={phase}>
      <div className="group/row flex items-start gap-3.5 px-6 py-3.5">
        <div className="flex w-18 shrink-0">{lead}</div>
        <div className="relative flex min-w-0 flex-1 flex-col gap-[7px]">
          {children}
          {actions ? (
            <div className="pointer-events-none absolute -top-[7.5px] right-0 flex items-center gap-0.5 bg-e-bg-deep opacity-0 shadow-[-20px_0_16px_var(--e-bg-deep)] transition-opacity duration-(--e-dur-1) ease-(--e-ease-out) focus-within:pointer-events-auto focus-within:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100 has-data-[tone=danger]:pointer-events-auto has-data-[tone=danger]:opacity-100">
              {actions}
            </div>
          ) : null}
        </div>
        {trailing}
      </div>
    </PresenceItem>
  );
}

/** Lead of an entry with nothing to play: its kind, or what a job is doing. */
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
