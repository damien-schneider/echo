import { Accordion } from "@base-ui/react/accordion";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { cn } from "@/lib/cn";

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
  question: string;
  value: string;
}

export function DisclosureItem({
  answer,
  question,
  value,
}: DisclosureItemProps) {
  return (
    <Accordion.Item
      className="group rounded-[28px] transition-[background-color,box-shadow] duration-200 hover:bg-fill-1 data-[open]:bg-surface-hi data-[open]:shadow-card sm:rounded-[32px]"
      value={value}
    >
      <Accordion.Header className="m-0">
        <Accordion.Trigger className="flex min-h-16 w-full cursor-pointer items-center justify-between gap-4 rounded-[inherit] py-3 pr-3 pl-5 text-left font-medium text-[16px] text-fg-2 leading-snug transition-colors hover:text-fg-1 group-data-[open]:text-fg-1 sm:pl-7">
          <span>{question}</span>
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-raised-hi to-raised text-fg-1 shadow-raised"
          >
            <DotIcon className="size-4 group-data-[open]:hidden" glyph="plus" />
            <DotIcon
              className="hidden size-4 group-data-[open]:block"
              glyph="minus"
            />
          </span>
        </Accordion.Trigger>
      </Accordion.Header>
      <Accordion.Panel className="h-(--accordion-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0">
        <div className="max-w-[680px] pr-6 pb-[26px] pl-5 text-[15px] text-fg-2 leading-[1.6] sm:pr-16 sm:pl-7">
          {answer}
        </div>
      </Accordion.Panel>
    </Accordion.Item>
  );
}
