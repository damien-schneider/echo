import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Link } from "@tanstack/react-router";
import { PageShell } from "@/components/site/page-shell";

export function NotFoundPage() {
  return (
    <PageShell
      actions={
        <>
          <ButtonLink render={<Link to="/" />} size="md" variant="solid">
            Back to the home page
          </ButtonLink>
          <ButtonLink render={<Link to="/faq" />} size="md" variant="ghost">
            Read the FAQ
          </ButtonLink>
        </>
      }
      className="pb-24 lg:pb-40"
      compact
      lead="The link may be old, or the page has moved."
      meta="404"
      title="This page doesn’t exist."
    />
  );
}
