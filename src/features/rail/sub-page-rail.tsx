import { Button } from "@ctrl-ui/react/ui/button";
import { useId } from "react";
import { TABS, type TabId } from "@/features/navigation/navigation";
import {
  type RailBadge,
  useNavigationStore,
} from "@/features/navigation/navigation-store";
import { StageTrack } from "@/features/rail/stage-track";
import { cn } from "@/lib/utils";

interface RailItemProps {
  badge?: RailBadge;
  isActive: boolean;
  label: string;
  onSelect: () => void;
}

const BADGE_DOT =
  "absolute inset-0 m-auto size-[7px] rounded-full transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)";

const badgeSummary = (badge: RailBadge | undefined) =>
  [
    badge?.count === undefined ? null : String(badge.count),
    badge?.alert ? "needs attention" : null,
  ].filter((part) => part !== null);

/** One rail row: red dot on alert, optional count; the here-bead slides over the rail (SubPageRail). */
export function RailItem({ label, badge, isActive, onSelect }: RailItemProps) {
  const summary = badgeSummary(badge).join(", ");
  const summaryId = useId();
  return (
    <>
      <Button
        active={isActive}
        aria-current={isActive ? "page" : undefined}
        aria-describedby={summary === "" ? undefined : summaryId}
        className="w-full justify-start"
        onClick={onSelect}
        variant="ghost"
      >
        <span aria-hidden="true" className="relative flex size-5 shrink-0">
          <span
            className={cn(
              BADGE_DOT,
              "bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]",
              !badge?.alert && "opacity-0"
            )}
          />
        </span>
        <span className="min-w-0 flex-1 truncate text-left">{label}</span>
        {badge?.count === undefined ? null : (
          <span
            aria-hidden="true"
            className={cn(
              "type-mono text-[11px] transition-colors duration-(--e-dur-1)",
              isActive ? "text-e-fg-2" : "text-e-fg-3"
            )}
          >
            {badge.count}
          </span>
        )}
      </Button>
      {/* outside the button, so its name stays the page name */}
      {summary === "" ? null : (
        <span className="sr-only" id={summaryId}>
          {summary}
        </span>
      )}
    </>
  );
}

// One row is 32px with 2px between rows; the bead centres on the row's 20px marker.
const BEAD_OFFSETS = [
  "translate-y-0",
  "translate-y-[34px]",
  "translate-y-[68px]",
  "translate-y-[102px]",
  "translate-y-[136px]",
  "translate-y-[170px]",
  "translate-y-[204px]",
  "translate-y-[238px]",
] as const;

/** Glowing dot on the open sub-page; it glides from row to row instead of jumping. */
const HereBead = ({ index }: { index: number }) => (
  <span
    aria-hidden="true"
    className={cn(
      "pointer-events-none absolute top-[12.5px] left-[14.5px] z-10 size-[7px] rounded-full bg-e-lit shadow-[0_0_8px_var(--e-glow-3)] transition-[translate,opacity] duration-(--e-dur-3) ease-(--e-ease-out)",
      BEAD_OFFSETS[Math.max(0, index)],
      index < 0 && "opacity-0"
    )}
  />
);

/** Sub-pages of the active tab; Dictate draws its stages on a dotted track. */
export function SubPageRail() {
  const tab: TabId = useNavigationStore((state) => state.tab);
  const activePage = useNavigationStore((state) => state.pages[state.tab]);
  const badges = useNavigationStore((state) => state.badges);
  const openDestination = useNavigationStore((state) => state.openDestination);
  const { pages, showsStageTrack, label } = TABS[tab];
  const currentIndex = pages.findIndex((page) => page.id === activePage);
  const alertIndex = pages.findIndex(
    (page) => badges[`${tab}/${page.id}`]?.alert
  );
  return (
    <nav
      aria-label={`${label} pages`}
      className="rail-items relative flex flex-col gap-0.5"
    >
      {showsStageTrack ? (
        <StageTrack
          alert={alertIndex}
          count={pages.length}
          current={currentIndex}
        />
      ) : null}
      {/* keyed on the tab: a new tab's bead appears in place, it doesn't fly over from the last tab's row */}
      <HereBead index={currentIndex} key={tab} />
      {pages.map((page) => (
        <RailItem
          badge={badges[`${tab}/${page.id}`]}
          isActive={page.id === activePage}
          key={page.id}
          label={page.label}
          onSelect={() => openDestination(`${tab}/${page.id}`)}
        />
      ))}
    </nav>
  );
}
