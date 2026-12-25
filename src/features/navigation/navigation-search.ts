import {
  type SubPageId,
  TAB_IDS,
  TABS,
  type TabId,
} from "@/features/navigation/navigation";

export interface SubPageMatch {
  label: string;
  page: SubPageId;
  tab: TabId;
  tabLabel: string;
}

interface SearchEntry extends SubPageMatch {
  keywords: readonly string[];
}

const ALL_SUB_PAGES: SearchEntry[] = TAB_IDS.flatMap((tab) =>
  TABS[tab].pages.map((page) => ({
    keywords: page.keywords,
    label: page.label,
    page: page.id,
    tab,
    tabLabel: TABS[tab].label,
  }))
);

const MATCH_RANKS = [
  (entry: SearchEntry, query: string) =>
    entry.label.toLowerCase().includes(query),
  (entry: SearchEntry, query: string) =>
    entry.tabLabel.toLowerCase().includes(query),
  (entry: SearchEntry, query: string) =>
    entry.keywords.some((keyword) => keyword.toLowerCase().includes(query)),
];

/** Sub-pages whose name, tab or settings match the query: name matches first. */
export const searchSubPages = (rawQuery: string): SubPageMatch[] => {
  const query = rawQuery.trim().toLowerCase();
  if (query === "") {
    return [];
  }
  const found = new Set<SearchEntry>();
  for (const matches of MATCH_RANKS) {
    for (const entry of ALL_SUB_PAGES) {
      if (matches(entry, query)) {
        found.add(entry);
      }
    }
  }
  return [...found].map(({ keywords: _keywords, ...match }) => match);
};
