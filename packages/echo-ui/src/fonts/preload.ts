import dotoLatin from "@fontsource-variable/doto/files/doto-latin-wght-normal.woff2?url";
import geistMonoLatin from "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2?url";
import hostGroteskLatin from "@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2?url";

// Latin files of the three faces, for <link rel="preload"> so text never reflows on swap.
export const preloadFontUrls = [
  hostGroteskLatin,
  dotoLatin,
  geistMonoLatin,
] as const;
