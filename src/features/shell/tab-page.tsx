import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import { CrossFade } from "@/features/cross-fade/cross-fade";
import { TABS, type TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { StatusPanel } from "@/features/settings/status-panel";
import { PageErrorBoundary } from "@/features/shell/page-error-boundary";
import { useDictateShortcutName } from "@/features/shortcuts/use-dictate-keys";
import { TRY_AGAIN } from "@/lib/copy";
import { thisDevice } from "@/lib/os";

type PageErrorFallback = (detail: string, reset: () => void) => ReactNode;

interface TabPageProps {
  /** Buttons on the right of the page head, e.g. "Export" on History. */
  actions?: ReactNode;
  children: ReactNode;
  /** Swaps (cross-fades) the body when it changes; the sub-page by default. */
  contentKey?: string;
  /** What a sub-page that crashed while rendering shows instead. */
  errorFallback?: PageErrorFallback;
  /** Right above the body and outside its cross-fade, so it stays put across sub-pages; it sets its own gap. */
  lead?: ReactNode;
  tab: TabId;
}

const pageCrash: PageErrorFallback = (detail, reset) => (
  <StatusPanel
    actions={
      <Button onClick={reset} size="md" variant="surface">
        <DotIcon name="redo" />
        {TRY_AGAIN}
      </Button>
    }
    description="The rest of Echo keeps working. Try again, or open another page."
    detail={detail}
    role="alert"
    title="This page couldn’t open"
    visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
  />
);

export function TabPage({
  tab,
  actions,
  children,
  contentKey,
  errorFallback = pageCrash,
  lead,
}: TabPageProps) {
  const { label } = TABS[tab];
  const page = useNavigationStore((state) => state.pages[tab]);
  const subtitle = TABS[tab].subtitle
    .replace("{shortcut}", useDictateShortcutName())
    .replace("{device}", thisDevice());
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
      <div className="flex flex-col">
        {lead}
        <CrossFade contentClassName="gap-9" swapKey={contentKey ?? page}>
          <PageErrorBoundary fallback={errorFallback} resetKey={page}>
            {children}
          </PageErrorBoundary>
        </CrossFade>
      </div>
    </div>
  );
}
