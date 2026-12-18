import { z } from "zod";

export const repoSchema = z.object({ stargazers_count: z.number() });

export const releaseSchema = z.object({
  assets: z.array(
    z.object({ browser_download_url: z.url(), name: z.string() })
  ),
  published_at: z.string(),
  tag_name: z.string(),
});

const versionPrefix = /^v/;

const downloadSuffixes = {
  linuxAppImage: ".AppImage",
  linuxDeb: ".deb",
  linuxRpm: ".rpm",
  macIntel: "_x64.dmg",
  macSilicon: "_aarch64.dmg",
  windowsArm64: "_arm64_en-US.msi",
  windowsX64: "_x64_en-US.msi",
} as const;

export type DownloadTarget = keyof typeof downloadSuffixes;
export type DownloadLinks = Record<DownloadTarget, string | null>;

export interface ReleaseInfo {
  downloads: DownloadLinks;
  publishedAt: string;
  version: string;
}

export function parseRelease(raw: unknown): ReleaseInfo | null {
  const parsed = releaseSchema.safeParse(raw);
  if (!parsed.success) {
    return null;
  }
  const { assets, published_at, tag_name } = parsed.data;
  const findAsset = (suffix: string) =>
    assets.find((asset) => asset.name.endsWith(suffix))?.browser_download_url ??
    null;
  const downloads: DownloadLinks = {
    linuxAppImage: findAsset(downloadSuffixes.linuxAppImage),
    linuxDeb: findAsset(downloadSuffixes.linuxDeb),
    linuxRpm: findAsset(downloadSuffixes.linuxRpm),
    macIntel: findAsset(downloadSuffixes.macIntel),
    macSilicon: findAsset(downloadSuffixes.macSilicon),
    windowsArm64: findAsset(downloadSuffixes.windowsArm64),
    windowsX64: findAsset(downloadSuffixes.windowsX64),
  };
  return {
    downloads,
    publishedAt: published_at,
    version: tag_name.replace(versionPrefix, ""),
  };
}

export function parseStars(raw: unknown) {
  const parsed = repoSchema.safeParse(raw);
  return parsed.success ? parsed.data.stargazers_count : null;
}

const compactNumber = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
  notation: "compact",
});

/** "842", "1.2K": short enough that the GitHub buttons keep their width. */
export function formatStars(stars: number) {
  return compactNumber.format(stars);
}

export function formatReleaseDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });
}
