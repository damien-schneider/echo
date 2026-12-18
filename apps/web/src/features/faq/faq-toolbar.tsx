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

export function FaqToolbar({ filter, onChange }: FaqToolbarProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      {/* ctrl-ui fields show focus on their rim, not a ring: 2 px in the text colour clears 3:1 like every other focus stop. */}
      <InputGroup
        className="w-full max-w-[360px] [--cui-field-border-width:2px] [--cui-field-focus-border-color:var(--e-fg-1)]"
        size="lg"
      >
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
        {/* Scrolls edge to edge on phones; the padding leaves room for the indicator's shadow. */}
        <div className="scroll-hint-x -mx-5 -my-3 px-5 py-3 sm:-mx-10 sm:px-10 lg:-mx-2 lg:px-2">
          <TabsList aria-label="Category" size="md">
            {filterOptions.map((option) => (
              <TabsTab key={option.id} value={option.id}>
                {option.label}
              </TabsTab>
            ))}
          </TabsList>
        </div>
      </Tabs>
    </div>
  );
}
