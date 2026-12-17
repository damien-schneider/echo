import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { themeInitScript } from "@/lib/theme";
import appCss from "@/styles.css?url";

const SITE_URL: string =
  import.meta.env.VITE_SITE_URL ?? "https://echo-app.site";
const schemaOrg = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      applicationCategory: "UtilitiesApplication",
      applicationSubCategory: "Speech Recognition",
      description:
        "Echo is free, open-source dictation and meeting transcription that runs on your computer. Speak into any app, polish selected text and get meeting notes without sending anything to the cloud.",
      downloadUrl: "https://github.com/damien-schneider/Echo/releases/latest",
      featureList: [
        "Dictation into any app with a global shortcut",
        "Polish and Chat on selected text with a local model",
        "Live meeting transcripts with speaker labels and summaries",
        "Every model runs on your computer",
        "File transcription without uploading",
        "Vocabulary, history and voice commands",
        "Free and open source (MIT license)",
      ],
      keywords:
        "speech to text, voice transcription, offline, private, whisper, multilingual dictation, AI dictation, open source",
      license: "https://opensource.org/licenses/MIT",
      name: "Echo",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      operatingSystem: ["macOS", "Windows", "Linux"],
      softwareHelp: {
        "@type": "CreativeWork",
        url: "https://github.com/damien-schneider/Echo",
      },
      url: SITE_URL,
    },
    {
      "@type": "Organization",
      logo: `${SITE_URL}/logo192.png`,
      name: "Echo",
      sameAs: ["https://github.com/damien-schneider/Echo", SITE_URL],
      url: SITE_URL,
    },
  ],
});
export const Route = createRootRoute({
  head: () => ({
    links: [
      ...(SITE_URL ? [{ href: SITE_URL, rel: "canonical" }] : []),
      {
        href: appCss,
        rel: "stylesheet",
      },
    ],
    meta: [
      {
        charSet: "utf-8",
      },
      {
        content: "width=device-width, initial-scale=1",
        name: "viewport",
      },
      {
        title: "Echo — Speak into any app. Nothing leaves your computer.",
      },
      {
        content:
          "Echo is free, open-source dictation and meeting transcription for macOS, Windows and Linux. Every model runs on your computer, so your voice never leaves it.",
        name: "description",
      },
      {
        content:
          "speech to text, offline dictation, voice transcription, whisper AI, private speech recognition, local transcription, open source dictation, macOS dictation, Windows dictation",
        name: "keywords",
      },
      {
        content: "Echo",
        property: "og:site_name",
      },
      {
        content: "Echo — Speak into any app. Nothing leaves your computer.",
        property: "og:title",
      },
      {
        content:
          "Private dictation and meeting transcription for macOS, Windows and Linux. Every model runs locally.",
        property: "og:description",
      },
      {
        content: `${SITE_URL}/opengraph-image.png`,
        property: "og:image",
      },
      ...(SITE_URL ? [{ content: SITE_URL, property: "og:url" }] : []),
      {
        content: "website",
        property: "og:type",
      },
      {
        content: "summary_large_image",
        name: "twitter:card",
      },
      {
        content: "Echo — Speak into any app. Nothing leaves your computer.",
        name: "twitter:title",
      },
      {
        content:
          "Private dictation and meeting transcription for macOS, Windows and Linux. Every model runs locally.",
        name: "twitter:description",
      },
      {
        content: "/opengraph-image.png",
        name: "twitter:image",
      },
    ],
  }),
  shellComponent: RootDocument,
});
function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          dangerouslySetInnerHTML={{ __html: schemaOrg }}
          type="application/ld+json"
        />
        <HeadContent />
      </head>
      <body className="min-h-screen bg-page font-grotesk text-fg-1">
        <a
          className="sr-only z-50 rounded-full bg-lit px-4 py-2 text-on-lit focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          href="#main"
        >
          Skip to content
        </a>
        <div className="relative">
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
        </div>
        <Scripts />
      </body>
    </html>
  );
}
