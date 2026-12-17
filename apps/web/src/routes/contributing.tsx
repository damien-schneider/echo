import { createFileRoute } from "@tanstack/react-router";
import { GithubIcon } from "@/components/icons/github-icon";
import { PageShell, Prose } from "@/components/site/page-shell";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { H2, InlineCode, List, P } from "@/components/ui/typography";
import { githubRepoUrl } from "@/lib/site-links";

export const Route = createFileRoute("/contributing")({
  component: ContributingPage,
  head: () => ({
    meta: [
      { title: "Contributing — Echo Speech-to-Text" },
      {
        content:
          "Help build Echo, the open-source offline speech-to-text app. Learn how to contribute code, report bugs, and improve the project.",
        name: "description",
      },
      {
        content: "Contributing — Echo Speech-to-Text",
        property: "og:title",
      },
      {
        content:
          "Help build Echo, the open-source offline speech-to-text app. Learn how to contribute code, report bugs, and improve the project.",
        property: "og:description",
      },
    ],
  }),
});
function ContributingPage() {
  return (
    <PageShell
      actions={
        <LumenButtonLink
          href={githubRepoUrl}
          rel="noopener noreferrer"
          size="lg"
          target="_blank"
          tone="primary"
        >
          <GithubIcon className="size-[18px]" />
          Visit GitHub repository
        </LumenButtonLink>
      }
      lead="Thank you for your interest in contributing to Echo. Contributions from the community make Echo better for everyone."
      meta="Contributing"
      muted="Open source, MIT license"
      title="Help build Echo"
    >
      <Prose>
        <H2>How to contribute</H2>
        <P>There are many ways you can contribute to Echo:</P>
        <List>
          <li>Reporting bugs and issues</li>
          <li>Suggesting new features</li>
          <li>Improving documentation</li>
          <li>Submitting pull requests with code changes</li>
        </List>

        <H2>Getting started</H2>
        <P>
          To get started with development, visit the GitHub repository and read
          the <InlineCode>CONTRIBUTING.md</InlineCode> file (if available) or
          the <InlineCode>README.md</InlineCode> for setup instructions.
        </P>
      </Prose>
    </PageShell>
  );
}
