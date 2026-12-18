import type { MacosPermission } from "@/features/permissions/permission-lifecycle";

interface PermissionCopyOptions {
  /** Only development builds: their permission belongs to another app identity. */
  developmentNote: string;
  isDevelopment: boolean;
  /** How the permission reads mid-sentence: "Accessibility" keeps its capital, "microphone" doesn't. */
  name: string;
  /** Pane under System Settings › Privacy & Security. */
  pane: string;
  /** Why Echo asks, shown before the user allows it. */
  purpose: string;
}

/** Banner words for every state of one macOS permission. */
export const permissionCopy = ({
  developmentNote,
  isDevelopment,
  name,
  pane,
  purpose,
}: PermissionCopyOptions): MacosPermission["copy"] => {
  const path = `System Settings › Privacy & Security › ${pane}`;
  const development = isDevelopment ? ` ${developmentNote}` : "";
  return {
    check_error: {
      button: "Try again",
      description: `Make sure Echo is on in ${path}, then try again.`,
      title: `Couldn’t check ${name} access`,
    },
    checking: {
      button: "Checking…",
      description: "This takes a moment.",
      title: `Checking ${name} access`,
    },
    denied: {
      button: "Allow access",
      description: `${purpose}${development}`,
      title: `Echo needs ${name} access`,
    },
    request_error: {
      button: "Try again",
      description: `Turn on Echo in ${path}, then try again.`,
      title: `Couldn’t request ${name} access`,
    },
    requesting: {
      button: "Requesting…",
      description: "macOS asks you to allow Echo.",
      title: `Requesting ${name} access`,
    },
    verifying: {
      button: "Check again",
      description: `Turn on Echo in ${path}. Echo notices the change on its own.${development}`,
      title: `Waiting for ${name} access`,
    },
  };
};
