import { cn } from "@ctrl-ui/react/lib/cn";
import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { DotIcon } from "@echo/ui/dot-icon";
import { NOTCH_TABS, TABS, type TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { NotchShape } from "@/features/shell/notch-shape";

export const TAB_PANEL_ID = "tab-panel";
export const notchTabId = (tab: TabId) => `notch-tab-${tab}`;

const IDLE_GLOW = "drop-shadow-[0_0_3px_var(--e-glow-1)]";
// One motion: width, lit pill, label and colour share the duration and easing, so the text turns dark with its pill.
const MOTION = "duration-(--e-dur-3) ease-(--e-ease-out)";
const TAB_MOTION = cn("transition-[padding,color]", MOTION);

const TAB_PADDING = {
  active:
    "[--cui-tabs-trigger-padding-inline-end:14px] [--cui-tabs-trigger-padding-inline-start:12px]",
  idle: "[--cui-tabs-trigger-padding-inline-end:9px] [--cui-tabs-trigger-padding-inline-start:9px]",
} as const;

/** The lit pill belongs to its tab, so it can never lag behind or overshoot the tab it lights. */
const LitPill = ({ isActive }: { isActive: boolean }) => (
  <span
    aria-hidden="true"
    className={cn(
      "bg-(image:--cui-tabs-indicator-background-image) pointer-events-none absolute inset-0 -z-10 rounded-full shadow-(--cui-tabs-indicator-shadow) transition-opacity",
      MOTION,
      isActive ? "opacity-100" : "opacity-0"
    )}
  />
);

const TabGlyph = ({ isActive, tab }: { isActive: boolean; tab: TabId }) => (
  <DotIcon
    className={cn(
      "size-[18px] transition-[scale,filter]",
      MOTION,
      isActive ? "scale-[0.944]" : IDLE_GLOW
    )}
    name={TABS[tab].glyph}
  />
);

// TabsTab must stay a direct child of TabsList: ctrl-ui counts tabs by element type.
const renderTab = (tab: TabId, activeTab: TabId) => {
  const { label } = TABS[tab];
  const isActive = tab === activeTab;
  return (
    <TabsTab
      aria-controls={isActive ? TAB_PANEL_ID : undefined}
      aria-label={label}
      className={cn(
        "gap-0",
        TAB_MOTION,
        TAB_PADDING[isActive ? "active" : "idle"]
      )}
      id={notchTabId(tab)}
      key={tab}
      value={tab}
    >
      <LitPill isActive={isActive} />
      <TabGlyph isActive={isActive} tab={tab} />
      {/* always rendered: the label opens and closes, so the notch morphs instead of jumping */}
      <span
        aria-hidden="true"
        className={cn(
          "grid transition-[grid-template-columns,opacity]",
          MOTION,
          isActive ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0"
        )}
      >
        <span className="min-w-0 overflow-hidden">
          <span className="block whitespace-nowrap pl-1.5">{label}</span>
        </span>
      </span>
    </TabsTab>
  );
};

/** The island stays black in light mode too. */
export function NotchTabs() {
  const activeTab = useNavigationStore((state) => state.tab);
  const openTab = useNavigationStore((state) => state.openTab);
  const [dictate, selection, ...rest] = NOTCH_TABS;
  const isGeneral = activeTab === "general";
  return (
    <div className="dark relative flex h-10 shrink-0 items-center pr-[17px] pl-[25px]">
      <NotchShape />
      <Tabs className="notch-tabs" onValueChange={openTab} value={activeTab}>
        <TabsList aria-label="Sections" className="gap-0.5">
          {renderTab(dictate, activeTab)}
          {renderTab(selection, activeTab)}
          <span
            aria-hidden="true"
            className="flex h-[30px] w-2.5 items-center justify-center"
          >
            <span className="size-[3px] rounded-full bg-e-fg-3" />
          </span>
          {rest.map((tab) => renderTab(tab, activeTab))}
          {/* puts the gear's centre on the bump's centre, 30px from the notch's right edge (notch-shape) */}
          <span aria-hidden="true" className="w-[30px] shrink-0" />
          {/* 26px in the bump's r18 arc: the same 5px inset as the tabs in the 40px bar */}
          <TabsTab
            aria-controls={isGeneral ? TAB_PANEL_ID : undefined}
            aria-label={TABS.general.label}
            className={cn(
              "[--cui-tabs-trigger-height:26px] [--cui-tabs-trigger-padding-inline-end:4px] [--cui-tabs-trigger-padding-inline-start:4px]",
              TAB_MOTION
            )}
            id={notchTabId("general")}
            value="general"
          >
            <LitPill isActive={isGeneral} />
            <TabGlyph isActive={isGeneral} tab="general" />
          </TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
}
