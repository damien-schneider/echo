import { Button } from "@ctrl-ui/react/ui/button";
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

/** One rail row: glowing bead when active, red dot on alert, optional count. */
export function RailItem({ label, badge, isActive, onSelect }: RailItemProps) {
  return (
    <Button
      active={isActive}
      aria-current={isActive ? "page" : undefined}
      className="w-full justify-start"
      onClick={onSelect}
      variant="ghost"
    >
      <span aria-hidden="true" className="relative flex size-5 shrink-0">
        {isActive ? (
          <span className="m-auto size-[7px] rounded-full bg-e-lit shadow-[0_0_8px_var(--e-glow-3)]" />
        ) : null}
        {badge?.alert ? (
          <span className="absolute inset-0 m-auto size-[7px] rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
        ) : null}
      </span>
      <span className="min-w-0 flex-1 truncate text-left">{label}</span>
      {badge?.count === undefined ? null : (
        <span
          aria-hidden="true"
          className={cn(
            "type-mono text-[11px]",
            isActive ? "text-e-fg-2" : "text-e-fg-3"
          )}
        >
          {badge.count}
        </span>
      )}
    </Button>
  );
}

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
