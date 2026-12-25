import { cn } from "@ctrl-ui/react/lib/cn";
import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { DotIcon } from "@echo/ui/dot-icon";
import { AnimatePresence, m } from "motion/react";
import { NOTCH_TABS, TABS, type TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { NotchMotion } from "@/features/shell/notch-motion";
import { NotchShape } from "@/features/shell/notch-shape";

export const TAB_PANEL_ID = "tab-panel";
export const notchTabId = (tab: TabId) => `notch-tab-${tab}`;

const IDLE_GLOW = "drop-shadow-[0_0_3px_var(--e-glow-1)]";

// 6 + 18 + 6: as wide as tall, so it shares the center of the island's round bump.
const GEAR_CIRCLE =
  "[--cui-tabs-trigger-padding-inline-end:6px] [--cui-tabs-trigger-padding-inline-start:6px]";

// Motion bends the corners back while it stretches the pill; it needs their radius here.
const PILL_CORNERS = { borderRadius: 15 } as const;

/** The lit pill; presence lets Motion read where it was before the labels change width. */
const OpenTabPill = ({ isOpen }: { isOpen: boolean }) => (
  <AnimatePresence initial={false}>
    {isOpen ? (
      <m.span
        animate={PILL_CORNERS}
        aria-hidden="true"
        className="notch-pill"
        initial={false}
        layoutCrossfade={false}
        layoutId="notch-pill"
      />
    ) : null}
  </AnimatePresence>
);

/** One icon tab; its name is a tooltip until the tab writes it out itself. */
const NotchTab = ({ activeTab, tab }: { activeTab: TabId; tab: TabId }) => {
  const isActive = activeTab === tab;
  const { glyph, label } = TABS[tab];
  const isGear = tab === "general";
  const writesName = isActive && !isGear;
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <TabsTab
            aria-controls={isActive ? TAB_PANEL_ID : undefined}
            aria-label={label}
            className={cn(isGear && GEAR_CIRCLE)}
            data-named={writesName || undefined}
            id={notchTabId(tab)}
            render={<m.button layout="position" layoutDependency={activeTab} />}
            value={tab}
          />
        }
      >
        <OpenTabPill isOpen={isActive} />
        <m.span layout="position" layoutDependency={activeTab}>
          <DotIcon
            className={cn("size-[18px]", !isActive && IDLE_GLOW)}
            name={glyph}
          />
        </m.span>
        {writesName ? <span className="notch-name">{label}</span> : null}
      </TooltipTrigger>
      <TooltipContent hidden={writesName} side="bottom">
        {label}
      </TooltipContent>
    </Tooltip>
  );
};

/** Title-bar tabs inside the island notch; the island stays black in light mode too. */
export function NotchTabs() {
  const activeTab = useNavigationStore((state) => state.tab);
  const openTab = useNavigationStore((state) => state.openTab);
  const [dictate, selection, ...rest] = NOTCH_TABS;
  return (
    <div className="dark relative flex h-10 shrink-0 items-center pr-[15px] pl-[25px]">
      <NotchMotion>
        <NotchShape activeTab={activeTab} />
        <Tabs className="notch-tabs" onValueChange={openTab} value={activeTab}>
          <TabsList aria-label="Sections" className="gap-0.5">
            <NotchTab activeTab={activeTab} tab={dictate} />
            <NotchTab activeTab={activeTab} tab={selection} />
            <m.span
              aria-hidden="true"
              className="flex h-[30px] w-2.5 items-center justify-center"
              layout="position"
              layoutDependency={activeTab}
            >
              <span className="size-[3px] rounded-full bg-e-fg-3" />
            </m.span>
            {rest.map((tab) => (
              <NotchTab activeTab={activeTab} key={tab} tab={tab} />
            ))}
            <span aria-hidden="true" className="w-7" />
            <NotchTab activeTab={activeTab} tab="general" />
          </TabsList>
        </Tabs>
      </NotchMotion>
    </div>
  );
}
