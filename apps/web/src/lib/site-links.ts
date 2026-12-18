export const SITE_URL: string =
  import.meta.env.VITE_SITE_URL ?? "https://echo-app.site";

export const githubRepo = { name: "Echo", owner: "damien-schneider" } as const;
export const githubRepoUrl = `https://github.com/${githubRepo.owner}/${githubRepo.name}`;
export const githubRepoApiUrl = `https://api.github.com/repos/${githubRepo.owner}/${githubRepo.name}`;
export const githubReleasesUrl = `${githubRepoUrl}/releases`;
export const latestReleaseUrl = `${githubReleasesUrl}/latest`;
export const githubIssuesUrl = `${githubRepoUrl}/issues`;
export const openGraphImageUrl = `${SITE_URL}/opengraph-image.png`;
