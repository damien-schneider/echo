import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { githubIssuesUrl } from "@/lib/site-links";

export const Route = createFileRoute("/roadmap")({
  component: RoadmapPage,
  head: () => ({
    meta: [
      { title: "Roadmap — Echo Speech-to-Text" },
      {
        content:
          "See what's coming next for Echo: planned features, upcoming improvements, and the future of private offline speech-to-text.",
        name: "description",
      },
      { content: "Roadmap — Echo Speech-to-Text", property: "og:title" },
      {
        content:
          "See what's coming next for Echo: planned features, upcoming improvements, and the future of private offline speech-to-text.",
        property: "og:description",
      },
    ],
  }),
});

function RoadmapPage() {
  return (
    <PageShell
      actions={
        <LumenButtonLink
          href={githubIssuesUrl}
          rel="noopener noreferrer"
          size="lg"
          target="_blank"
          tone="raised"
        >
          See GitHub issues
          <DotIcon className="size-4 text-fg-3" glyph="external" />
        </LumenButtonLink>
      }
      lead="The roadmap will be published here soon. Until then, GitHub issues show what is planned and what is being worked on."
      meta="Roadmap"
      muted="Published here soon"
      title="What comes next"
    />
  );
}
