import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { pageHead } from "@/features/seo/page-head";
import { githubIssuesUrl } from "@/lib/site-links";

export const Route = createFileRoute("/roadmap")({
  component: RoadmapPage,
  head: () =>
    pageHead({
      description:
        "What’s next for Echo: planned features and improvements to private dictation and meeting transcription.",
      path: "/roadmap",
      title: "Roadmap · Echo",
    }),
});

function RoadmapPage() {
  return (
    <PageShell
      actions={
        <ButtonLink
          href={githubIssuesUrl}
          rel="noopener noreferrer"
          size="lg"
          target="_blank"
          variant="surface"
        >
          See GitHub issues
          <DotIcon className="text-e-fg-3" name="external" />
        </ButtonLink>
      }
      lead="The roadmap will be published here soon. Until then, GitHub issues show what is planned and what is being worked on."
      meta="Roadmap"
      muted="Published here soon"
      title="What comes next"
    />
  );
}
