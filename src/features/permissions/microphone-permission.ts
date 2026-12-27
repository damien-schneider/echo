import { invoke } from "@tauri-apps/api/core";
import { requestMicrophonePermission } from "tauri-plugin-macos-permissions-api";
import { z } from "zod";
import type { MacosPermission } from "@/features/permissions/lifecycle/permission-lifecycle";
import { permissionCopy } from "@/features/permissions/permission-copy";
import { getNormalizedOsPlatform, type OsPlatform } from "@/lib/os";

const MicStatusSchema = z.enum(["authorized", "denied", "not_determined"]);

const microphoneStatus = async () =>
  MicStatusSchema.parse(await invoke("get_microphone_permission_status"));

interface MicrophoneCopyOptions {
  isDevelopment: boolean;
  platform: OsPlatform;
}

const MICROPHONE = { name: "microphone", pane: "Microphone" };

export const microphoneCopy = ({
  isDevelopment,
  platform,
}: MicrophoneCopyOptions) =>
  platform === "windows"
    ? permissionCopy({
        ...MICROPHONE,
        purpose:
          "Turn on microphone access for desktop apps in Windows Settings.",
        system: "windows",
      })
    : permissionCopy({
        ...MICROPHONE,
        developmentNote:
          "In development the permission belongs to the app that launched Echo.",
        isDevelopment,
        purpose:
          "macOS asks once. If you said no before, Echo opens System Settings instead.",
      });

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
  copy: microphoneCopy({
    isDevelopment: Boolean(import.meta.env.DEV),
    platform: getNormalizedOsPlatform(),
  }),
  label: "Microphone",
};
