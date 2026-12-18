import {
  canInstallUpdate,
  UPDATE_FAILED,
  type UpdateSnapshot,
  updateActionLabel,
} from "@/features/updates/update-status";

export interface AboutUpdateView {
  action: "check" | "install" | null;
  actionLabel: string | null;
  label: string;
  tone: "ok" | "news" | "busy" | "error" | "muted";
}

const busy = (label: string): AboutUpdateView => ({
  action: null,
  actionLabel: null,
  label,
  tone: "busy",
});

const errorView = (snapshot: UpdateSnapshot): AboutUpdateView => {
  const label = snapshot.error ?? UPDATE_FAILED;
  return canInstallUpdate(snapshot)
    ? {
        action: "install",
        actionLabel: updateActionLabel(snapshot),
        label,
        tone: "error",
      }
    : { action: "check", actionLabel: "Check again", label, tone: "error" };
};

/** What the About window says about updates, and the one button it offers. */
export const aboutUpdateView = (snapshot: UpdateSnapshot): AboutUpdateView => {
  switch (snapshot.phase) {
    case "available":
      return {
        action: "install",
        actionLabel: updateActionLabel(snapshot),
        label:
          snapshot.version === null
            ? "An update is ready"
            : `Version ${snapshot.version} is ready`,
        tone: "news",
      };
    case "checking":
      return busy("Checking…");
    case "downloading":
      return busy(
        snapshot.progress === null
          ? "Downloading…"
          : `Downloading ${snapshot.progress}%`
      );
    case "installing":
      return busy("Installing…");
    case "error":
      return errorView(snapshot);
    case "unsupported":
      return {
        action: null,
        actionLabel: null,
        label: "This build updates outside Echo",
        tone: "muted",
      };
    default:
      return {
        action: "check",
        actionLabel: "Check again",
        label: "Up to date",
        tone: "ok",
      };
  }
};
