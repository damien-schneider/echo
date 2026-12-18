import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { Tabs, TabsList, TabsTab } from "@ctrl-ui/react/ui/tabs";
import { DotIcon } from "@echo/ui/dot-icon";
import { type FaqFilter, faqCategories } from "@/data/faq";

const filterOptions = [{ id: "all", label: "All" }, ...faqCategories] as const;

interface FaqToolbarProps {
  filter: FaqFilter;
  onChange: (filter: FaqFilter) => void;
}

// Same L Search and L Segmented controls the app builds from ctrl-ui.
export function FaqToolbar({ filter, onChange }: FaqToolbarProps) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <InputGroup className="w-full max-w-[360px]" size="lg">
        <InputGroupAddon>
          <DotIcon className="text-e-fg-3" name="search" />
        </InputGroupAddon>
        <Input
          aria-label="Search questions"
          onChange={(event) =>
            onChange({ ...filter, query: event.target.value })
          }
          placeholder="Search questions"
          type="search"
          value={filter.query}
        />
      </InputGroup>
      <Tabs<FaqFilter["category"]>
        onValueChange={(category) => onChange({ ...filter, category })}
        value={filter.category}
      >
        <TabsList aria-label="Category" scrollable size="md">
          {filterOptions.map((option) => (
            <TabsTab key={option.id} value={option.id}>
              {option.label}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
