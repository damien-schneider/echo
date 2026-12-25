import { createFileRoute } from "@tanstack/react-router";
import { PageShell, Prose } from "@/components/site/page-shell";
import { H2, P } from "@/components/ui/typography";
import { pageHead } from "@/features/seo/page-head";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () =>
    pageHead({
      description:
        "Echo runs on your computer. What stays local, and the few requests Echo and this website make.",
      noIndex: true,
      path: "/privacy",
      title: "Privacy policy · Echo",
    }),
});

function PrivacyPage() {
  return (
    <PageShell meta="Last updated December 18, 2026" title="Privacy policy">
      <Prose>
        <H2>1. What stays on your computer</H2>
        <P>
          Echo runs every model on your computer: speech recognition, speaker
          labels, meeting summaries and the language model behind Polish and
          Chat. Your voice, transcripts, meetings, notes and history stay on
          your computer. We don’t run servers that receive them, and Echo has no
          account.
        </P>

        <H2>2. Requests Echo makes</H2>
        <P>
          Echo connects to the internet in two cases. When you download a model,
          it fetches the file from Hugging Face (huggingface.co). When it checks
          for updates, it asks GitHub (github.com) for the latest release.
          Hugging Face and GitHub may log your IP address under their own
          privacy policies. Neither request contains your audio or text.
        </P>

        <H2>3. Requests this website makes</H2>
        <P>
          This website asks the GitHub API (api.github.com) from your browser
          for the latest version, its download links and the star count. It
          stores your light or dark theme choice in your browser. It sets no
          cookies and uses no analytics.
        </P>

        <H2>4. Analytics</H2>
        <P>
          Neither Echo nor this website uses analytics or tracking services.
        </P>

        <H2>5. Contact</H2>
        <P>
          Questions about this policy are welcome as an issue on our GitHub
          repository.
        </P>
      </Prose>
    </PageShell>
  );
}
