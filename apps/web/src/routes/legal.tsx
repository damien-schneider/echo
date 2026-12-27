import { createFileRoute } from "@tanstack/react-router";
import { PageShell, Prose } from "@/components/site/page-shell";
import { H2, P, TextLink } from "@/components/ui/typography";
import { publisherIdentity } from "@/data/publisher";
import { pageHead } from "@/features/seo/page-head";
import { githubIssuesUrl } from "@/lib/site-links";

export const Route = createFileRoute("/legal")({
  component: LegalNoticePage,
  head: () =>
    pageHead({
      description:
        "Who publishes Echo and this website, who hosts it, and how to reach us.",
      path: "/legal",
      title: "Legal notice · Echo",
    }),
});

function LegalNoticePage() {
  return (
    <PageShell meta="Last updated December 27, 2026" title="Legal notice">
      <Prose>
        <H2>1. Publisher</H2>
        <P>
          Echo and this website are published by {publisherIdentity}, also the
          publication director.
        </P>

        <H2>2. Host</H2>
        <P>
          This website is hosted by OVH SAS, 2 rue Kellermann, 59100 Roubaix,
          France, phone +33 9 72 10 10 07.
        </P>

        <H2>3. Contact</H2>
        <P>
          To reach us,{" "}
          <TextLink href={githubIssuesUrl}>open an issue on GitHub</TextLink>.
          Issues are public, so leave out anything private. For a private
          request, write to the postal address above.
        </P>
      </Prose>
    </PageShell>
  );
}
