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

interface NavigationState {
  /** Keyed by "<tab>/<sub-page>". */
  badges: Partial<Record<string, RailBadge>>;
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
    const { [`${tab}/${page}`]: _removed, ...rest } = get().badges;
    set({ badges: badge ? { ...rest, [`${tab}/${page}`]: badge } : rest });
  },
}));

/** The active sub-page of a tab, typed for that tab. */
export const useActivePage = <T extends TabId>(tab: T): SubPageId<T> =>
  useNavigationStore((state) => state.pages[tab]);
