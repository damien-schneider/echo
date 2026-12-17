import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { DotIcon } from "@/components/ui/dot-icon";
import { NOTCH_TABS, TABS, type TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { NotchShape } from "@/features/shell/notch-shape";
import { cn } from "@/lib/utils";

const IDLE_GLOW = "drop-shadow-[0_0_3px_var(--e-glow-1)]";

// TabsTab must stay a direct child of TabsList: ctrl-ui counts tabs by element type.
const renderTab = (tab: TabId, activeTab: TabId) => {
  const { glyph, label } = TABS[tab];
  const isActive = tab === activeTab;
  return (
    <TabsTab aria-label={label} key={tab} value={tab}>
      <DotIcon
        className={isActive ? "size-[17px]" : cn("size-[18px]", IDLE_GLOW)}
        name={glyph}
      />
      {isActive ? <span>{label}</span> : null}
    </TabsTab>
  );
};

/** Title-bar tabs inside the island notch; the island stays black in light mode too. */
export function NotchTabs() {
  const activeTab = useNavigationStore((state) => state.tab);
  const openTab = useNavigationStore((state) => state.openTab);
  const [dictate, selection, ...rest] = NOTCH_TABS;
  return (
    <div className="dark relative flex h-10 shrink-0 items-center pr-[15px] pl-[25px]">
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
          <span aria-hidden="true" className="w-[21px]" />
          <TabsTab aria-label={TABS.general.label} value="general">
            <DotIcon
              className={cn(
                "size-[18px]",
                activeTab !== "general" && IDLE_GLOW
              )}
              name={TABS.general.glyph}
            />
          </TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
}
