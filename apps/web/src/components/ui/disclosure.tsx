import { Accordion } from "@base-ui/react/accordion";
import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";

interface DisclosureListProps {
  children: ReactNode;
  className?: string;
  defaultOpen?: string[];
}

export function DisclosureList({
  children,
  className,
  defaultOpen,
}: DisclosureListProps) {
  return (
    <Accordion.Root
      className={cn("flex flex-col gap-2", className)}
      defaultValue={defaultOpen}
      multiple
    >
      {children}
    </Accordion.Root>
  );
}

interface DisclosureItemProps {
  answer: ReactNode;
  className?: string;
  // h2 directly under a page h1, h3 under a section h2.
  headingLevel?: 2 | 3;
  question: string;
  value: string;
}

export function DisclosureItem({
  answer,
  className,
  headingLevel = 3,
  question,
  value,
}: DisclosureItemProps) {
  return (
    <Accordion.Item
      className={cn(
        "group rounded-[32px] transition-[background-color,box-shadow,opacity] duration-(--e-dur-2) hover:bg-e-fill-1 has-[button:active]:bg-e-fill-2 data-[open]:bg-e-surface-hi data-[open]:shadow-(--e-card-shadow)",
        className
      )}
      value={value}
    >
      <Accordion.Header
        className="m-0"
        render={(props) =>
          headingLevel === 2 ? <h2 {...props} /> : <h3 {...props} />
        }
      >
        {/* 14 px inset on top and right keeps the 36 px button concentric with the 32 px corner. */}
        <Accordion.Trigger className="group/trigger type-copy flex w-full cursor-pointer items-start justify-between gap-4 rounded-[inherit] py-3.5 pr-3.5 pl-5 text-left font-medium text-e-fg-2 leading-snug transition-[color] hover:text-e-fg-1 group-data-[open]:text-e-fg-1 sm:pl-7">
          <span className="py-[7px]">{question}</span>
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-linear-to-b from-e-raised-hi to-e-raised text-e-fg-1 shadow-(--e-raised-shadow) transition-[scale] group-active/trigger:scale-[0.97]"
          >
            <DotIcon
              className="col-start-1 row-start-1 transition-[opacity,rotate] duration-(--e-dur-2) group-data-[open]:rotate-90 group-data-[open]:opacity-0"
              name="plus"
            />
            <DotIcon
              className="col-start-1 row-start-1 -rotate-90 opacity-0 transition-[opacity,rotate] duration-(--e-dur-2) group-data-[open]:rotate-0 group-data-[open]:opacity-100"
              name="minus"
            />
          </span>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height,opacity] duration-(--e-dur-3) ease-(--e-ease-out) data-[ending-style]:h-0 data-[starting-style]:h-0 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0">
        <div className="type-copy-sm max-w-[680px] pr-6 pb-[26px] pl-5 text-e-fg-2 leading-[1.6] sm:pr-16 sm:pl-7">
          {answer}
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
