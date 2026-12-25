import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Link } from "@tanstack/react-router";
import { DisclosureItem, DisclosureList } from "@/components/ui/disclosure";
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
          <ButtonLink render={<Link to="/faq" />} size="md" variant="surface">
            Full FAQ
          </ButtonLink>
          <ButtonLink render={<Link to="/vs" />} size="md" variant="ghost">
            Compare
          </ButtonLink>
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
