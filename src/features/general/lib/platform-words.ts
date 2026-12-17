import { getNormalizedOsPlatform } from "@/lib/os";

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
