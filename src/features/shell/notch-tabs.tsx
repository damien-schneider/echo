import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { DotIcon } from "@/components/ui/dot-icon";
import { NOTCH_TABS, TABS, type TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { NotchShape } from "@/features/shell/notch-shape";
import { cn } from "@/lib/utils";

export const TAB_PANEL_ID = "tab-panel";
export const notchTabId = (tab: TabId) => `notch-tab-${tab}`;

const IDLE_GLOW = "drop-shadow-[0_0_3px_var(--e-glow-1)]";
const MOTION = "duration-(--e-dur-3) ease-(--e-ease-out)";
// Text flips fast, so it never sits dark on the black notch after the pill has left.
const TAB_MOTION =
  "transition-[padding,color] [transition-duration:var(--e-dur-3),var(--e-dur-1)] ease-(--e-ease-out)";

// Design: idle 36×30 (9 | icon 18 | 9), active 12 | icon 17 | 7 | label | 14.
const TAB_PADDING = {
  active:
    "[--cui-tabs-trigger-padding-inline-end:14px] [--cui-tabs-trigger-padding-inline-start:12px]",
  idle: "[--cui-tabs-trigger-padding-inline-end:9px] [--cui-tabs-trigger-padding-inline-start:9px]",
} as const;

// TabsTab must stay a direct child of TabsList: ctrl-ui counts tabs by element type.
const renderTab = (tab: TabId, activeTab: TabId) => {
  const { glyph, label } = TABS[tab];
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
      <DotIcon
        className={cn(
          "size-[18px] transition-[scale,filter]",
          MOTION,
          isActive ? "scale-[0.944]" : IDLE_GLOW
        )}
        name={glyph}
      />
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

/** Title-bar tabs inside the island notch; the island stays black in light mode too. */
export function NotchTabs() {
  const activeTab = useNavigationStore((state) => state.tab);
  const openTab = useNavigationStore((state) => state.openTab);
  const [dictate, selection, ...rest] = NOTCH_TABS;
  const isGeneral = activeTab === "general";
  return (
    <div className="dark relative flex h-10 shrink-0 items-center pr-4 pl-[25px]">
      <NotchShape />
      <Tabs
        className="notch-tabs"
        data-gear-active={isGeneral ? "" : undefined}
        onValueChange={openTab}
        value={activeTab}
      >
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
          {/* puts the gear's centre on the bump's centre (notch-shape GEAR_CENTRE_FROM_RIGHT) */}
          <span aria-hidden="true" className="w-[29px] shrink-0" />
          <TabsTab
            aria-controls={isGeneral ? TAB_PANEL_ID : undefined}
            aria-label={TABS.general.label}
            className={cn(
              "[--cui-tabs-trigger-height:28px] [--cui-tabs-trigger-padding-inline-end:5px] [--cui-tabs-trigger-padding-inline-start:5px]",
              TAB_MOTION
            )}
            id={notchTabId("general")}
            value="general"
          >
            <DotIcon
              className={cn(
                "size-[18px] transition-[filter]",
                MOTION,
                !isGeneral && IDLE_GLOW
              )}
              name={TABS.general.glyph}
            />
          </TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
}
