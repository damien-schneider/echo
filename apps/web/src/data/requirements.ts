// Mirrors src-tauri/tauri.conf.json (minimumSystemVersion) and the release runners in .github/workflows/release.yml.
export const systemRequirements = {
  linux: "64-bit, glibc 2.35 or later (2.39 for AppImage and .rpm)",
  macos: "macOS 10.15 or later",
  voxtral: "an Apple Silicon Mac with 16 GB of memory",
  windows: "Windows 10 or later, 64-bit",
} as const;
