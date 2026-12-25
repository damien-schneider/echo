import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { createFileRoute } from "@tanstack/react-router";
import { GithubIcon } from "@/components/icons/github-icon";
import { PageShell, Prose } from "@/components/site/page-shell";
import { H2, InlineCode, List, P } from "@/components/ui/typography";
import { pageHead } from "@/features/seo/page-head";
import { githubRepoUrl } from "@/lib/site-links";

export const Route = createFileRoute("/contributing")({
  component: ContributingPage,
  head: () =>
    pageHead({
      description:
        "Help build Echo, the open-source dictation and meeting app. How to report bugs, suggest features and contribute code.",
      path: "/contributing",
      title: "Contributing · Echo",
    }),
});
function ContributingPage() {
  return (
    <PageShell
      actions={
        <ButtonLink
          href={githubRepoUrl}
          rel="noopener noreferrer"
          size="lg"
          target="_blank"
          variant="solid"
        >
          <GithubIcon className="size-(--cui-button-icon)" />
          Visit GitHub repository
        </ButtonLink>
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
