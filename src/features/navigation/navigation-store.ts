import { create } from "zustand";
import {
  firstPageOf,
  parseDestination,
  type SubPageId,
  type TabId,
} from "@/features/navigation/navigation";

type PagesByTab = { [T in TabId]: SubPageId<T> };

export interface RailBadge {
  alert?: boolean;
  count?: number;
}

type BadgeKey = `${TabId}/${SubPageId}`;

/** Where a rail item's badge is kept. */
export const badgeKey = <T extends TabId>(tab: T, page: SubPageId<T>) =>
  `${tab}/${page}` satisfies BadgeKey;

interface NavigationState {
  badges: Partial<Record<BadgeKey, RailBadge>>;
  pages: PagesByTab;
  tab: TabId;
}

interface NavigationStore extends NavigationState {
  openDestination: (payload: unknown) => boolean;
  openPage: <T extends TabId>(tab: T, page: SubPageId<T>) => void;
  openTab: (tab: TabId) => void;
  setRailBadge: <T extends TabId>(
    tab: T,
    page: SubPageId<T>,
    badge: RailBadge | null
  ) => void;
}

export const initialNavigationState = (): NavigationState => ({
  badges: {},
  pages: {
    dictate: firstPageOf("dictate"),
    general: firstPageOf("general"),
    history: firstPageOf("history"),
    meetings: firstPageOf("meetings"),
    selection: firstPageOf("selection"),
  },
  tab: "dictate",
});

export const useNavigationStore = create<NavigationStore>()((set, get) => ({
  ...initialNavigationState(),
  openDestination: (payload) => {
    const destination = parseDestination(payload);
    if (!destination) {
      return false;
    }
    set((state) => ({
      pages: destination.page
        ? { ...state.pages, [destination.tab]: destination.page }
        : state.pages,
      tab: destination.tab,
    }));
    return true;
  },
  openPage: (tab, page) =>
    set((state) => ({ pages: { ...state.pages, [tab]: page }, tab })),
  openTab: (tab) => set({ tab }),
  setRailBadge: (tab, page, badge) => {
    const key = badgeKey(tab, page);
    const { [key]: _removed, ...rest } = get().badges;
    set({ badges: badge ? { ...rest, [key]: badge } : rest });
  },
}));

/** The active sub-page of a tab, typed for that tab. */
export const useActivePage = <T extends TabId>(tab: T): SubPageId<T> =>
  useNavigationStore((state) => state.pages[tab]);
