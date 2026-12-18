import { useSyncExternalStore } from "react";
import {
  parseRelease,
  parseStars,
  type ReleaseInfo,
} from "@/lib/github-release";
import { githubRepoApiUrl } from "@/lib/site-links";

// A hung request would leave the badge on "Checking…" forever.
const requestTimeoutMs = 8000;

interface GithubData {
  release: ReleaseInfo | null;
  stars: number | null;
  status: "loading" | "ready" | "error";
}

const loadingData: GithubData = {
  release: null,
  stars: null,
  status: "loading",
};

let snapshot = loadingData;
let requested = false;
const listeners = new Set<() => void>();

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(requestTimeoutMs),
  });
  if (!response.ok) {
    throw new Error(`GitHub responded ${response.status}`);
  }
  return response.json();
}

async function loadGithubData() {
  const [repo, release] = await Promise.allSettled([
    fetchJson(githubRepoApiUrl),
    fetchJson(`${githubRepoApiUrl}/releases/latest`),
  ]);
  const parsedRelease =
    release.status === "fulfilled" ? parseRelease(release.value) : null;
  snapshot = {
    release: parsedRelease,
    stars: repo.status === "fulfilled" ? parseStars(repo.value) : null,
    status: parsedRelease ? "ready" : "error",
  };
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!requested) {
    requested = true;
    loadGithubData();
  }
  return () => listeners.delete(listener);
}

const getSnapshot = () => snapshot;
const getServerSnapshot = () => loadingData;

// One shared request for every component that shows stars or release links.
export function useGithubData() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
