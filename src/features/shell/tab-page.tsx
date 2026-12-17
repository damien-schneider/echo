import type { ReactNode } from "react";
import { TABS, type TabId } from "@/features/navigation/navigation";

interface TabPageProps {
  /** Buttons on the right of the page head, e.g. "Export" on History. */
  actions?: ReactNode;
  children: ReactNode;
  tab: TabId;
}

/** Page frame every tab renders: Doto title, subtitle, then its sections 36px apart. */
export function TabPage({ tab, actions, children }: TabPageProps) {
  const { label, subtitle } = TABS[tab];
  return (
    <div className="flex flex-col gap-9">
      <header className="flex items-end justify-between gap-4 px-6">
        <div className="flex min-w-0 flex-col gap-2.5">
          <h1 className="type-page-title text-e-fg-1" id={`${tab}-title`}>
            {label}
          </h1>
          <p className="type-page-subtitle text-e-fg-3">{subtitle}</p>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </header>
      <div className="flex flex-col gap-8">{children}</div>
    </div>
  );
}
