import {
  checkAccessibilityPermission,
  requestAccessibilityPermission,
} from "tauri-plugin-macos-permissions-api";
import type { MacosPermission } from "@/features/permissions/lifecycle/permission-lifecycle";
import { permissionCopy } from "@/features/permissions/permission-copy";

export const accessibilityPermission: MacosPermission = {
  id: "accessibility",
  check: checkAccessibilityPermission,
  copy: permissionCopy({
    developmentNote:
      "If a development entry is already enabled, remove it and add the rebuilt executable again.",
    isDevelopment: import.meta.env.DEV,
    name: "Accessibility",
    pane: "Accessibility",
    purpose: "It lets Echo paste into other apps and read the text you select.",
  }),
  label: "Accessibility",
  request: requestAccessibilityPermission,
};
