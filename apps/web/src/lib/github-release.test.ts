import { describe, expect, test } from "bun:test";
import {
  formatReleaseDate,
  formatStars,
  parseRelease,
  parseStars,
} from "@/lib/github-release";

const asset = (name: string) => ({
  browser_download_url: `https://github.com/damien-schneider/Echo/releases/download/v0.8.23/${name}`,
  name,
});

describe("parseRelease", () => {
  test("maps each platform to its installer", () => {
    const release = parseRelease({
      assets: [
        asset("Echo-0.8.23-1.x86_64.rpm"),
        asset("Echo-0.8.23-1.x86_64.rpm.sig"),
        asset("Echo_0.8.23_aarch64.dmg"),
        asset("Echo_0.8.23_amd64.AppImage"),
        asset("Echo_0.8.23_amd64.deb"),
        asset("Echo_0.8.23_arm64_en-US.msi"),
        asset("Echo_0.8.23_x64.dmg"),
        asset("Echo_0.8.23_x64_en-US.msi"),
      ],
      published_at: "2026-11-25T22:25:46Z",
      tag_name: "v0.8.23",
    });
    expect(release?.version).toBe("0.8.23");
    expect(release?.downloads.linuxRpm).toEndWith(".x86_64.rpm");
    expect(release?.downloads.macSilicon).toEndWith("_aarch64.dmg");
    expect(release?.downloads.macIntel).toEndWith("_x64.dmg");
    expect(release?.downloads.windowsArm64).toEndWith("_arm64_en-US.msi");
    expect(release?.downloads.windowsX64).toEndWith("_x64_en-US.msi");
    expect(release?.downloads.linuxDeb).toEndWith("_amd64.deb");
    expect(release?.downloads.linuxAppImage).toEndWith(".AppImage");
  });

  test("leaves missing installers empty", () => {
    const release = parseRelease({
      assets: [],
      published_at: "2026-11-25T22:25:46Z",
      tag_name: "v1.0.0",
    });
    expect(release?.downloads.macSilicon).toBeNull();
  });

  test("rejects malformed responses", () => {
    expect(parseRelease({ message: "API rate limit exceeded" })).toBeNull();
  });
});

describe("parseStars", () => {
  test("reads the star count", () => {
    expect(parseStars({ stargazers_count: 29 })).toBe(29);
  });

  test("returns null for malformed responses", () => {
    expect(parseStars({})).toBeNull();
  });
});

test("formatReleaseDate uses the short UTC date", () => {
  expect(formatReleaseDate("2026-11-25T22:25:46Z")).toBe("Nov 25, 2026");
});

describe("formatStars", () => {
  test("keeps star counts to a few characters", () => {
    expect(formatStars(842)).toBe("842");
    expect(formatStars(1234)).toBe("1.2K");
    expect(formatStars(12_345)).toBe("12.3K");
  });
});
