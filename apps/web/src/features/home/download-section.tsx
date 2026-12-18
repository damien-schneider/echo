import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { standaloneLinkRecipe } from "@/components/ui/interactive";
import {
  sectionTargetClass,
  siteColumnClass,
} from "@/components/ui/section-heading";
import { Swap } from "@/components/ui/swap";
import { systemRequirements } from "@/data/requirements";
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
  // The recommended build per platform is the solid or raised pill; the others stay ghost.
  variant: "ghost" | "solid" | "surface";
}

const platforms: readonly {
  downloads: readonly PlatformDownload[];
  name: string;
  requirement: string;
}[] = [
  {
    downloads: [
      { label: "Intel", target: "macIntel", variant: "ghost" },
      { label: "Apple Silicon", target: "macSilicon", variant: "solid" },
    ],
    name: "macOS",
    requirement: systemRequirements.macos,
  },
  {
    downloads: [
      { label: "ARM64", target: "windowsArm64", variant: "ghost" },
      { label: "x64", target: "windowsX64", variant: "surface" },
    ],
    name: "Windows",
    requirement: systemRequirements.windows,
  },
  {
    downloads: [
      { label: ".deb", target: "linuxDeb", variant: "ghost" },
      { label: ".rpm", target: "linuxRpm", variant: "ghost" },
      { label: "AppImage", target: "linuxAppImage", variant: "surface" },
    ],
    name: "Linux",
    requirement: systemRequirements.linux,
  },
];

function ReleaseBadge() {
  const { release, status } = useGithubData();
  const version = release ? `Echo ${release.version}` : "Echo";
  const statusLines = [
    { content: "Checking the latest version…", id: "loading" },
    {
      content: release
        ? `Released ${formatReleaseDate(release.publishedAt)}`
        : "",
      id: "ready",
    },
    { content: "Latest version on GitHub", id: "error" },
  ] as const;
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative size-[200px]">
        <span className="absolute -top-2.5 -left-5 size-[240px] rounded-full bg-[radial-gradient(closest-side,var(--e-haze-2),var(--e-haze-0))] blur-2xl" />
        <img
          alt="Echo app icon"
          className="relative m-4 size-[168px]"
          decoding="async"
          height={168}
          loading="lazy"
          src="/echo-app-icon.webp"
          width={168}
        />
      </div>
      <div aria-live="polite" className="flex flex-col items-center gap-1">
        <p className="type-copy-sm font-medium text-e-fg-1">
          <Swap
            className="justify-items-center"
            current={status === "ready" ? "version" : "name"}
            items={[
              { content: "Echo", id: "name" },
              { content: version, id: "version" },
            ]}
          />
        </p>
        <p className="type-mono text-e-fg-3">
          <Swap
            className="justify-items-center"
            current={status}
            items={statusLines}
          />
        </p>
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
        <h3 className="type-title text-e-fg-1">{platform.name}</h3>
        <p className="type-label text-e-fg-3">{platform.requirement}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {platform.downloads.map((download) => (
          <ButtonLink
            aria-label={`Download Echo for ${platform.name}, ${download.label}`}
            className={download.variant === "ghost" ? undefined : "w-40"}
            href={links?.[download.target] ?? latestReleaseUrl}
            key={download.target}
            size="md"
            variant={download.variant}
          >
            <DotIcon name="download" size={15} />
            {download.label}
          </ButtonLink>
        ))}
      </div>
    </li>
  );
}

function ReleasesLink() {
  return (
    <p className="type-label flex flex-wrap items-center gap-2">
      <span className="flex-1 text-e-fg-3">
        Release notes and older versions are on GitHub.
      </span>
      <a
        className={standaloneLinkRecipe}
        href={githubReleasesUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        All releases on GitHub
        <DotIcon className="text-e-fg-2" name="external" size={13} />
      </a>
    </p>
  );
}

export function DownloadSection() {
  const { release } = useGithubData();
  return (
    <section
      aria-labelledby="download-title"
      className={cn(
        siteColumnClass,
        sectionTargetClass,
        "flex justify-center pt-24 lg:pt-40"
      )}
      id="download"
      tabIndex={-1}
    >
      <div className="flex w-full max-w-[760px] flex-col items-center gap-10">
        <ReleaseBadge />
        <div className="flex w-full flex-col gap-8">
          <div className="flex flex-col items-center gap-3 text-center">
            <h2 className="type-headline text-e-fg-1" id="download-title">
              Download Echo
            </h2>
            <p className="type-copy text-e-fg-2">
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
          <ReleasesLink />
        </div>
      </div>
    </section>
  );
}
