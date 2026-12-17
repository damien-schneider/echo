import { Link } from "@tanstack/react-router";
import { DisclosureItem, DisclosureList } from "@/components/ui/disclosure";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import { featuredFaqEntries } from "@/data/faq";

export function FaqSection() {
  const [firstEntry] = featuredFaqEntries;
  return (
    <SiteSection
      className="flex flex-col gap-10"
      id="faq"
      labelledBy="faq-title"
    >
      <SectionHead
        id="faq-title"
        lead="More answers on the FAQ page. Compare puts Echo next to other dictation apps."
        title="Questions"
      >
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <LumenButtonLink render={<Link to="/faq" />} tone="raised">
            Full FAQ
          </LumenButtonLink>
          <LumenButtonLink render={<Link to="/vs" />} tone="ghost">
            Compare
          </LumenButtonLink>
        </div>
      </SectionHead>
      <DisclosureList defaultOpen={firstEntry ? [firstEntry.id] : undefined}>
        {featuredFaqEntries.map((entry) => (
          <DisclosureItem
            answer={entry.answer}
            key={entry.id}
            question={entry.question}
            value={entry.id}
          />
        ))}
      </DisclosureList>
    </SiteSection>
  );
}
