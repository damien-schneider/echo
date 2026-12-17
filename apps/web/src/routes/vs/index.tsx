import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButtonLink } from "@/components/ui/lumen-button";

export const Route = createFileRoute("/vs/")({
  component: VsIndexPage,
  head: () => ({
    meta: [
      {
        title: "Echo vs Alternatives — Free Offline Speech-to-Text Comparison",
      },
      {
        content:
          "Compare Echo to Super Whisper, Wispr Flow, Dragon, MacWhisper, Buzz, Handy, VoiceInk, and Otter.ai. Free, private, open-source dictation for macOS, Windows, and Linux.",
        name: "description",
      },
      {
        content:
          "Echo vs Alternatives — Free Offline Speech-to-Text Comparison",
        property: "og:title",
      },
      {
        content:
          "Compare Echo to Super Whisper, Wispr Flow, Dragon, MacWhisper, Buzz, Handy, VoiceInk, and Otter.ai. Free, private, open-source dictation for macOS, Windows, and Linux.",
        property: "og:description",
      },
    ],
  }),
});
type ComparisonSlug =
  | "/vs/wispr-flow"
  | "/vs/otter-ai"
  | "/vs/whisper-desktop"
  | "/vs/super-whisper"
  | "/vs/dragon"
  | "/vs/voiceink"
  | "/vs/handy"
  | "/vs/buzz"
  | "/vs/macwhisper"
  | "/vs/apple-dictation";
interface Comparison {
  badges: string[];
  competitor: string;
  description: string;
  headline: string;
  slug: ComparisonSlug;
}
interface ComparisonGroup {
  category: string;
  description: string;
  items: Comparison[];
  label: string;
}
const comparisonGroups: readonly ComparisonGroup[] = [
  {
    category: "cloud",
    description: "For privacy-focused users who don't want audio in the cloud",
    items: [
      {
        badges: ["100% Offline", "Free vs $15/mo", "No Account"],
        competitor: "Wispr Flow",
        description:
          "Wispr Flow sends every word you say to their servers — despite SOC 2 certification. Echo processes everything locally. Same workflow, zero cloud.",
        headline: "Echo vs Wispr Flow",
        slug: "/vs/wispr-flow",
      },
      {
        badges: ["Real-Time Dictation", "Offline", "Free Forever"],
        competitor: "Otter.ai",
        description:
          "Otter.ai is for meeting transcription. Echo is for real-time dictation. Both are useful — but only Echo keeps your audio on your device.",
        headline: "Echo vs Otter.ai",
        slug: "/vs/otter-ai",
      },
      {
        badges: ["Global Shortcuts", "Auto-Paste", "VAD", "LLM Refinement"],
        competitor: "Whisper Desktop",
        description:
          "Both use Whisper models, but Echo adds global shortcuts, auto-paste, VAD, and LLM refinement — making it a real daily driver.",
        headline: "Echo vs Whisper Desktop",
        slug: "/vs/whisper-desktop",
      },
    ],
    label: "Cloud Alternatives",
  },
  {
    category: "paid",
    description: "For budget-conscious users looking for free alternatives",
    items: [
      {
        badges: ["Free vs $249", "Windows + Linux", "Open Source"],
        competitor: "Super Whisper",
        description:
          "Super Whisper costs $249.99 for lifetime access to software that runs on your own hardware. Echo does the same core job for free.",
        headline: "Echo vs Super Whisper",
        slug: "/vs/super-whisper",
      },
      {
        badges: ["Free vs $699", "macOS + Linux", "Modern AI"],
        competitor: "Dragon Dictate",
        description:
          "Dragon costs $699, dropped macOS support in 2018, and won't run on Apple Silicon. Echo is free, runs everywhere, and uses modern AI.",
        headline: "Echo vs Dragon",
        slug: "/vs/dragon",
      },
      {
        badges: ["Free vs $49", "MIT License", "Cross-Platform"],
        competitor: "VoiceInk",
        description:
          "VoiceInk is GPL-licensed and costs $25–$49. It requires macOS 14 Sonoma. Echo is MIT-licensed, free, and runs on all platforms.",
        headline: "Echo vs VoiceInk",
        slug: "/vs/voiceink",
      },
    ],
    label: "Paid Apps",
  },
  {
    category: "foss",
    description: "For the FOSS community comparing open-source options",
    items: [
      {
        badges: ["Built on Handy", "LLM Tool-Calling", "Polished UI"],
        competitor: "Handy",
        description:
          "Echo is built on top of Handy. Both are MIT-licensed, free, and cross-platform. Echo adds LLM tool-calling, animations, and more polish.",
        headline: "Echo vs Handy",
        slug: "/vs/handy",
      },
      {
        badges: ["Auto-Paste Dictation", "VAD", "LLM Refinement"],
        competitor: "Buzz",
        description:
          "Buzz is excellent for file transcription. Echo is optimized for the 'speak and it types for you' daily dictation workflow.",
        headline: "Echo vs Buzz",
        slug: "/vs/buzz",
      },
      {
        badges: ["Global Shortcuts", "Auto-Paste", "Better UX"],
        competitor: "Whisper Desktop",
        description:
          "Whisper Desktop is a basic GUI for Whisper. Echo adds the features needed to make it a daily driver for voice dictation.",
        headline: "Echo vs Whisper Desktop",
        slug: "/vs/whisper-desktop",
      },
    ],
    label: "Open Source Alternatives",
  },
  {
    category: "platform",
    description: "For cross-platform users comparing platform-locked options",
    items: [
      {
        badges: ["Live Dictation", "Windows + Linux", "Free"],
        competitor: "MacWhisper",
        description:
          "MacWhisper transcribes existing audio files on macOS. Echo types for you in real time across macOS, Windows, and Linux.",
        headline: "Echo vs MacWhisper",
        slug: "/vs/macwhisper",
      },
      {
        badges: ["Cross-Platform", "Whisper Accuracy", "Open Source"],
        competitor: "Apple Dictation",
        description:
          "Apple Dictation is macOS-only and uses older models. Echo brings Whisper accuracy and cross-platform support with no Apple ID.",
        headline: "Echo vs Apple Dictation",
        slug: "/vs/apple-dictation",
      },
    ],
    label: "Platform-Specific Tools",
  },
];
function ComparisonCard({ item }: { item: Comparison }) {
  return (
    <li>
      <Link
        className="group flex h-full flex-col gap-4 rounded-[32px] bg-surface p-7 shadow-card transition-colors hover:bg-surface-hi"
        to={item.slug}
      >
        <h3 className="font-semibold text-[18px] text-fg-1 tracking-[-0.2px]">
          {item.headline}
        </h3>
        <p className="flex-1 text-[14px] text-fg-2 leading-[1.6]">
          {item.description}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {item.badges.map((badge) => (
            <li
              className="rounded-full bg-fill-2 px-2.5 py-1 font-medium text-[12px] text-fg-2"
              key={badge}
            >
              {badge}
            </li>
          ))}
        </ul>
        <span className="flex items-center gap-1.5 pt-1 font-medium text-[13px] text-fg-2 transition-colors group-hover:text-fg-1">
          See comparison
          <DotIcon className="size-3.5" glyph="chevron-right" />
        </span>
      </Link>
    </li>
  );
}

function ComparisonGroupSection({ group }: { group: ComparisonGroup }) {
  const titleId = `compare-${group.category}`;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2
          className="font-dot font-extrabold text-[24px] text-fg-1 leading-[1.2] sm:text-[28px]"
          id={titleId}
        >
          {group.label}
        </h2>
        <p className="text-[15px] text-fg-3">{group.description}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map((item) => (
          <ComparisonCard item={item} key={item.slug} />
        ))}
      </ul>
    </section>
  );
}

function VsIndexPage() {
  return (
    <PageShell
      actions={
        <LumenButtonLink
          render={<Link hash="download" to="/" />}
          size="lg"
          tone="primary"
        >
          <DotIcon className="size-4" glyph="download" />
          Download Echo
        </LumenButtonLink>
      }
      lead="See how Echo compares to popular speech-to-text tools. Being free, offline and open source tends to win on privacy and price."
      meta="Compare"
      muted="The alternatives"
      title="Echo vs"
    >
      <div className="mt-16 flex flex-col gap-20 lg:mt-24">
        {comparisonGroups.map((group) => (
          <ComparisonGroupSection group={group} key={group.category} />
        ))}
      </div>
      <DownloadCta
        className="mt-24 lg:mt-32"
        text="Echo is free, open source and runs on your computer. No account, no cloud, no tracking, no subscription."
        title="The verdict is simple"
      />
    </PageShell>
  );
}
