import { createFileRoute } from "@tanstack/react-router";
import { PageShell, Prose } from "@/components/site/page-shell";
import { H2, P, TextLink } from "@/components/ui/typography";
import { publisherIdentity } from "@/data/publisher";
import { pageHead } from "@/features/seo/page-head";
import { githubIssuesUrl } from "@/lib/site-links";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () =>
    pageHead({
      description:
        "Echo runs on your computer. What stays local, and the few requests Echo and this website make.",
      path: "/privacy",
      title: "Privacy policy · Echo",
    }),
});

function PrivacyPage() {
  return (
    <PageShell meta="Last updated December 27, 2026" title="Privacy policy">
      <Prose>
        <H2>1. Who is responsible</H2>
        <P>
          The person responsible for the personal data described here is{" "}
          {publisherIdentity}.
        </P>

        <H2>2. What stays on your computer</H2>
        <P>
          Echo runs every model on your computer: speech recognition, speaker
          labels, meeting summaries and the language model behind Polish and
          Chat. Your voice, transcripts, meetings, notes and history stay on
          your computer. We don’t run servers that receive them, and Echo has no
          account.
        </P>
        <P>
          Echo can also save the text you type. This is off until you turn it
          on, and that text stays on your computer too.
        </P>

        <H2>3. Requests Echo makes</H2>
        <P>
          When you download a model, Echo fetches the file from Hugging Face
          (huggingface.co). For updates, it asks GitHub (github.com) for the
          latest release shortly after it starts and every six hours, and
          downloads the new version when you choose to install it. On Windows,
          the installer also gets WebView2 from Microsoft if your computer
          doesn’t have it. None of these requests contains your audio or text.
        </P>
        <P>
          If a Chat reply contains an image from the web, Echo loads it from the
          site that hosts it.
        </P>
        <P>
          Each request shows your IP address to the company or site that answers
          it.
        </P>

        <H2>4. Requests this website makes</H2>
        <P>
          OVH hosts this website. Its server receives your IP address and
          browser details when you open a page. Your browser also asks the
          GitHub API (api.github.com) for the latest version, its download links
          and the star count, so GitHub receives them too.
        </P>
        <P>
          This website sets no cookies. It remembers your light or dark theme in
          your browser when you switch it, and your scroll position until you
          close the tab.
        </P>

        <H2>5. Analytics</H2>
        <P>
          Neither Echo nor this website uses analytics or tracking services.
        </P>

        <H2>6. Legal basis and transfers</H2>
        <P>
          These requests serve to show you this website, download the models you
          choose, keep Echo up to date and show images in Chat. The legal basis
          is our legitimate interest in doing that.
        </P>
        <P>
          Hugging Face, GitHub and Microsoft are American companies, so your IP
          address can go to the United States. GitHub is certified under the
          EU-U.S. Data Privacy Framework. Each company follows its own privacy
          policy:{" "}
          <TextLink href="https://huggingface.co/privacy">
            Hugging Face
          </TextLink>
          ,{" "}
          <TextLink href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement">
            GitHub
          </TextLink>{" "}
          and{" "}
          <TextLink href="https://www.microsoft.com/privacy/privacystatement">
            Microsoft
          </TextLink>
          .
        </P>

        <H2>7. Your rights</H2>
        <P>
          You can ask to see, correct or erase your personal data, to limit its
          use, or object to it. To ask,{" "}
          <TextLink href={githubIssuesUrl}>open an issue on GitHub</TextLink>.
          Issues are public, so leave out anything private. For a private
          request, write to the postal address in section 1.
        </P>
        <P>
          You can also{" "}
          <TextLink href="https://www.cnil.fr/fr/adresser-une-plainte">
            complain to the CNIL
          </TextLink>
          , the French data protection authority.
        </P>
      </Prose>
    </PageShell>
  );
}
