import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButtonLink, type LumenTone } from "@/components/ui/lumen-button";
import { useGithubData } from "@/hooks/use-github-data";
import {
  type DownloadLinks,
  type DownloadTarget,
  formatReleaseDate,
} from "@/lib/github-release";
import { githubReleasesUrl, latestReleaseUrl } from "@/lib/site-links";

interface PlatformDownload {
  label: string;
  target: DownloadTarget;
  tone: LumenTone;
}

const platforms: readonly {
  downloads: readonly PlatformDownload[];
  name: string;
  requirement: string;
}[] = [
  {
    downloads: [
      { label: "Intel", target: "macIntel", tone: "ghost" },
      { label: "Apple Silicon", target: "macSilicon", tone: "primary" },
    ],
    name: "macOS",
    requirement: "macOS 11 or later",
  },
  {
    downloads: [
      { label: "ARM64", target: "windowsArm64", tone: "ghost" },
      { label: "x64", target: "windowsX64", tone: "raised" },
    ],
    name: "Windows",
    requirement: "Windows 10 or later, 64-bit",
  },
  {
    downloads: [
      { label: ".deb", target: "linuxDeb", tone: "ghost" },
      { label: ".rpm", target: "linuxRpm", tone: "ghost" },
      { label: "AppImage", target: "linuxAppImage", tone: "raised" },
    ],
    name: "Linux",
    requirement: "glibc 2.28 or later",
  },
];

function ReleaseBadge() {
  const { release, status } = useGithubData();
  const statusText = {
    error: "Latest version on GitHub",
    loading: "Checking the latest version…",
    ready: release ? `Released ${formatReleaseDate(release.publishedAt)}` : "",
  }[status];
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-[200px]">
        <span className="absolute -top-2.5 -left-5 size-[240px] rounded-full bg-[radial-gradient(closest-side,var(--e-haze-2),var(--e-haze-0))] blur-2xl" />
        <img
          alt="Echo app icon"
          className="relative m-4 size-[168px]"
          height={168}
          src="/echo-app-icon.png"
          width={168}
        />
      </div>
      <div aria-live="polite" className="flex flex-col items-center gap-1">
        <p className="font-medium text-[15px] text-fg-1">
          {release ? `Echo ${release.version}` : "Echo"}
        </p>
        <p className="font-mono text-[12px] text-fg-3">{statusText}</p>
      </div>
    </div>
  );
}

function PlatformRow({
  links,
  platform,
}: {
  links: DownloadLinks | null;
  platform: (typeof platforms)[number];
}) {
  return (
    <li className="flex flex-col gap-4 py-4 sm:h-20 sm:flex-row sm:items-center sm:gap-5 sm:py-0">
      <div className="flex flex-1 flex-col gap-[3px]">
        <h3 className="font-semibold text-[17px] text-fg-1 tracking-[-0.2px]">
          {platform.name}
        </h3>
        <p className="text-[13px] text-fg-3">{platform.requirement}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {platform.downloads.map((download) => (
          <LumenButtonLink
            aria-label={`Download Echo for ${platform.name}, ${download.label}`}
            className={download.tone === "ghost" ? undefined : "w-40"}
            href={links?.[download.target] ?? latestReleaseUrl}
            key={download.target}
            tone={download.tone}
          >
            <DotIcon className="size-[15px]" glyph="download" />
            {download.label}
          </LumenButtonLink>
        ))}
      </div>
    </li>
  );
}

export function DownloadSection() {
  const { release } = useGithubData();
  return (
    <section
      aria-labelledby="download-title"
      className="mx-auto flex w-full max-w-[1440px] justify-center px-5 pt-24 sm:px-10 lg:px-40 lg:pt-40"
      id="download"
    >
      <div className="flex w-full max-w-[760px] flex-col items-center gap-10">
        <ReleaseBadge />
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2
              className="font-dot font-extrabold text-[28px] text-fg-1 leading-[1.2] sm:text-[36px]"
              id="download-title"
            >
              Download Echo
            </h2>
            <p className="text-[16px] text-fg-2 leading-[1.55]">
              Free under the MIT license. No account, no tracking, no cloud.
            </p>
          </div>
          <ul className="flex flex-col">
            {platforms.map((platform) => (
              <PlatformRow
                key={platform.name}
                links={release?.downloads ?? null}
                platform={platform}
              />
            ))}
          </ul>
          <p className="flex flex-wrap items-center gap-2 text-[13px]">
            <span className="flex-1 text-fg-3">
              Release notes and older versions are on GitHub.
            </span>
            <a
              className="flex items-center gap-2 rounded-sm font-medium text-fg-1 hover:underline"
              href={githubReleasesUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              All releases on GitHub
              <DotIcon className="size-[13px] text-fg-2" glyph="external" />
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
