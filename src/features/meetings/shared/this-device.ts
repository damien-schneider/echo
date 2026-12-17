import { getNormalizedOsPlatform } from "@/lib/os";

/** "this Mac" in the design's copy; Windows and Linux read "this computer". */
export const thisDevice = () =>
  getNormalizedOsPlatform() === "mac" ? "this Mac" : "this computer";
