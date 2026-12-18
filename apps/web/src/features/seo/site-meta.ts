import { githubRepoUrl, latestReleaseUrl, SITE_URL } from "@/lib/site-links";

export const siteTitle =
  "Echo · Speak into any app. Nothing leaves your computer.";

export const siteDescription =
  "Echo is free, open-source dictation and meeting transcription for macOS, Windows and Linux. Every model runs on your computer, so your voice never leaves it.";

export const schemaOrg = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      applicationCategory: "UtilitiesApplication",
      applicationSubCategory: "Speech Recognition",
      description: siteDescription,
      downloadUrl: latestReleaseUrl,
      featureList: [
        "Dictation into any app with a global shortcut",
        "Polish and Chat on selected text with a local language model",
        "Live meeting transcripts with speaker labels and summaries",
        "Every model runs on your computer",
        "File transcription without uploading",
        "Fix words, history and voice commands",
        "Free and open source (MIT license)",
      ],
      keywords:
        "speech to text, voice transcription, offline, private, whisper, multilingual dictation, meeting transcription, open source",
      license: "https://opensource.org/licenses/MIT",
      name: "Echo",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      operatingSystem: ["macOS", "Windows", "Linux"],
      softwareHelp: { "@type": "CreativeWork", url: githubRepoUrl },
      url: SITE_URL,
    },
    {
      "@type": "Organization",
      logo: `${SITE_URL}/logo192.png`,
      name: "Echo",
      sameAs: [githubRepoUrl, SITE_URL],
      url: SITE_URL,
    },
  ],
});
