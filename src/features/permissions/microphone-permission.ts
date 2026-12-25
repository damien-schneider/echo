import { invoke } from "@tauri-apps/api/core";
import { requestMicrophonePermission } from "tauri-plugin-macos-permissions-api";
import { z } from "zod";
import type { MacosPermission } from "@/features/permissions/lifecycle/permission-lifecycle";
import { permissionCopy } from "@/features/permissions/permission-copy";

const MicStatusSchema = z.enum(["authorized", "denied", "not_determined"]);

const microphoneStatus = async () =>
  MicStatusSchema.parse(await invoke("get_microphone_permission_status"));

export const microphonePermission: MacosPermission = {
  id: "microphone",
  check: async () => (await microphoneStatus()) === "authorized",
  request: async () => {
    if ((await microphoneStatus()) === "denied") {
      await invoke("open_microphone_settings");
      return;
    }
    await requestMicrophonePermission();
  },
  copy: permissionCopy({
    developmentNote:
      "In development the permission belongs to the app that launched Echo.",
    isDevelopment: import.meta.env.DEV,
    name: "microphone",
    pane: "Microphone",
    purpose:
      "macOS asks once. If you said no before, Echo opens System Settings instead.",
  }),
  label: "Microphone",
};
