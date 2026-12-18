import { platform as tauriPlatform } from "@tauri-apps/plugin-os";

export type OsPlatform = "mac" | "windows" | "linux";

let cachedPlatform: OsPlatform | null = null;

const navigatorPlatform = (): OsPlatform => {
  if (typeof navigator === "undefined") {
    return "windows";
  }

  const userAgent = navigator.userAgent.toLowerCase();
  if (userAgent.includes("mac os x")) {
    return "mac";
  }
  if (userAgent.includes("win")) {
    return "windows";
  }
  return "linux";
};

const tauriOsPlatform = (): OsPlatform | null => {
  // tests and the website have no Tauri window to ask
  if (typeof window === "undefined") {
    return null;
  }
  try {
    switch (tauriPlatform()) {
      case "macos":
        return "mac";
      case "windows":
        return "windows";
      case "linux":
        return "linux";
      default:
        return null;
    }
  } catch (error) {
    console.error("Failed to determine raw OS platform", error);
    return null;
  }
};

export function getNormalizedOsPlatform(): OsPlatform {
  cachedPlatform ??= tauriOsPlatform() ?? navigatorPlatform();
  return cachedPlatform;
}

const REVEAL_LABELS = {
  linux: "Open folder",
  mac: "Show in Finder",
  windows: "Show in Explorer",
} as const;

const DEVICE_NAMES = {
  linux: "this computer",
  mac: "this Mac",
  windows: "this PC",
} as const;

/** Button label for opening a folder in the system file manager. */
export const revealFolderLabel = () => REVEAL_LABELS[getNormalizedOsPlatform()];

/** "this Mac" in copy, worded for the platform Echo runs on. */
export const thisDevice = () => DEVICE_NAMES[getNormalizedOsPlatform()];

const TRAY_NAMES = {
  linux: "the tray",
  mac: "the menu bar",
  windows: "the system tray",
} as const;

/** Where Echo's status icon lives: "the menu bar" on a Mac. */
export const trayName = () => TRAY_NAMES[getNormalizedOsPlatform()];
