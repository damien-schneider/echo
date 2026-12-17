import { useState } from "react";
import { TAB_IDS, TABS } from "@/features/navigation/navigation";
import {
  type SubPageMatch,
  searchSubPages,
} from "@/features/navigation/navigation-search";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { RailSearch } from "@/features/rail/rail-search";
import { RailItem, SubPageRail } from "@/features/rail/sub-page-rail";
import { MonoLabel } from "@/features/settings/mono-label";

function SearchResults({
  matches,
  onOpen,
}: {
  matches: SubPageMatch[];
  onOpen: (match: SubPageMatch) => void;
}) {
  if (matches.length === 0) {
    return (
      <p className="type-row-desc px-2.5 text-e-fg-3" role="status">
        No page matches.
      </p>
    );
  }
  return (
    <nav aria-label="Search results" className="rail-items flex flex-col gap-3">
      {TAB_IDS.map((tab) => {
        const inTab = matches.filter((match) => match.tab === tab);
        if (inTab.length === 0) {
          return null;
        }
        return (
          <div className="flex flex-col gap-0.5" key={tab}>
            <MonoLabel className="px-2.5 pb-1" size="sm" tone="faint">
              {TABS[tab].label}
            </MonoLabel>
            {inTab.map((match) => (
              <RailItem
                isActive={false}
                key={match.page}
                label={match.label}
                onSelect={() => onOpen(match)}
              />
            ))}
          </div>
        );
      })}
    </nav>
  );
}

/** Left column: search pill, then the active tab's sub-pages or the search results. */
export function RailColumn() {
  const [query, setQuery] = useState("");
  const openDestination = useNavigationStore((state) => state.openDestination);
  const matches = searchSubPages(query);
  const openMatch = (match: SubPageMatch | undefined) => {
    if (match) {
      openDestination(`${match.tab}/${match.page}`);
      setQuery("");
    }
  };
  return (
    <aside className="flex w-[136px] shrink-0 flex-col gap-3.5">
      <RailSearch
        onChange={setQuery}
        onSubmit={() => openMatch(matches[0])}
        query={query}
      />
      {query.trim() === "" ? (
        <SubPageRail />
      ) : (
        <SearchResults matches={matches} onOpen={openMatch} />
      )}
    </aside>
  );
}
