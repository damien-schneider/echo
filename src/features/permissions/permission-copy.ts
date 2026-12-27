import type { MacosPermission } from "@/features/permissions/lifecycle/permission-lifecycle";

/** The app where each system keeps its permissions. */
export const SETTINGS_APPS = {
  linux: "your system settings",
  mac: "System Settings",
  windows: "Windows Settings",
} as const;

/** What the person turns on, and where. */
const SYSTEM_WORDS = {
  mac: {
    allow: "Allow access",
    requesting: "macOS asks you to allow Echo.",
    section: `${SETTINGS_APPS.mac} › Privacy & Security`,
    switchFor: (_permission: string) => "Echo",
  },
  // Windows has no switch for Echo alone: one governs every desktop app
  windows: {
    allow: "Open Settings",
    requesting: `Opening ${SETTINGS_APPS.windows}.`,
    section: `${SETTINGS_APPS.windows} › Privacy & security`,
    switchFor: (permission: string) => `${permission} access for desktop apps`,
  },
} as const;

interface PermissionCopyOptions {
  /** Only development builds: their permission belongs to another app identity. */
  developmentNote?: string;
  isDevelopment?: boolean;
  /** How the permission reads mid-sentence: "Accessibility" keeps its capital, "microphone" doesn't. */
  name: string;
  /** Pane under the privacy section of the settings. */
  pane: string;
  /** Why Echo asks, shown before the user allows it. */
  purpose: string;
  system?: keyof typeof SYSTEM_WORDS;
}

export const permissionCopy = ({
  developmentNote,
  isDevelopment = false,
  name,
  pane,
  purpose,
  system = "mac",
}: PermissionCopyOptions): MacosPermission["copy"] => {
  const words = SYSTEM_WORDS[system];
  const path = `${words.section} › ${pane}`;
  const access = words.switchFor(name);
  const development =
    isDevelopment && developmentNote ? ` ${developmentNote}` : "";
  return {
    check_error: {
      button: "Try again",
      description: `Make sure ${access} is on in ${path}, then try again.`,
      title: `Couldn’t check ${name} access`,
    },
    checking: {
      button: "Checking…",
      description: "This takes a moment.",
      title: `Checking ${name} access`,
    },
    denied: {
      button: words.allow,
      description: `${purpose}${development}`,
      title: `Echo needs ${name} access`,
    },
    request_error: {
      button: "Try again",
      description: `Turn on ${access} in ${path}, then try again.`,
      title: `Couldn’t request ${name} access`,
    },
    requesting: {
      button: "Requesting…",
      description: words.requesting,
      title: `Requesting ${name} access`,
    },
    verifying: {
      button: "Check again",
      description: `Turn on ${access} in ${path}. Echo notices the change on its own.${development}`,
      title: `Waiting for ${name} access`,
    },
  };
};
