import { invoke } from "@tauri-apps/api/core";
import { useEffect, useEffectEvent, useState } from "react";
import {
  checkAccessibilityPermission,
  requestAccessibilityPermission,
  requestMicrophonePermission,
} from "tauri-plugin-macos-permissions-api";
import { z } from "zod";
import {
  missingSetupSteps,
  type Readiness,
} from "@/features/dictate/setup/setup-steps";
import { useTranscriptionReadiness } from "@/features/meeting/use-transcription-readiness";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { getNormalizedOsPlatform } from "@/lib/os";

const MicStatusSchema = z.enum(["authorized", "denied", "not_determined"]);
type MicStatus = z.infer<typeof MicStatusSchema>;

const readMicrophone = async (): Promise<MicStatus | null> =>
  MicStatusSchema.safeParse(await invoke("get_microphone_permission_status"))
    .data ?? null;

const readAccessibility = async (): Promise<Readiness> => {
  if (getNormalizedOsPlatform() !== "mac") {
    return "ready";
  }
  const granted = z.boolean().safeParse(await checkAccessibilityPermission());
  if (!granted.success) {
    return "unknown";
  }
  return granted.data ? "ready" : "missing";
};

const micReadiness = (status: MicStatus | null): Readiness => {
  if (status === null) {
    return "unknown";
  }
  return status === "authorized" ? "ready" : "missing";
};

/** Permission checks, refreshed when the window comes back to the front until granted. */
const usePermissions = () => {
  const [microphone, setMicrophone] = useState<MicStatus | null>(null);
  const [accessibility, setAccessibility] = useState<Readiness>("unknown");
  // granted access stays granted here; the shell banners watch for revokes
  const refresh = useEffectEvent(() => {
    if (microphone !== "authorized") {
      readMicrophone()
        .then(setMicrophone)
        .catch(() => setMicrophone(null));
    }
    if (accessibility !== "ready") {
      readAccessibility()
        .then(setAccessibility)
        .catch(() => setAccessibility("unknown"));
    }
  });
  useEffect(() => {
    refresh();
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);
  const allowMicrophone = async () => {
    if (microphone === "denied") {
      await invoke("open_microphone_settings");
    } else {
      await requestMicrophonePermission();
    }
    refresh();
  };
  const openAccessibility = async () => {
    await requestAccessibilityPermission();
    refresh();
  };
  return { accessibility, allowMicrophone, microphone, openAccessibility };
};

/** What still stands between the user and a first dictation, with the stage dots in the rail. */
export const useSetupState = () => {
  const permissions = usePermissions();
  const model = useTranscriptionReadiness();
  const readiness = {
    accessibility: permissions.accessibility,
    microphone: micReadiness(permissions.microphone),
    model: model.known && !model.ready ? "missing" : "ready",
  } satisfies Record<string, Readiness>;
  const steps = missingSetupSteps(readiness);
  const setRailBadge = useNavigationStore((state) => state.setRailBadge);
  const modelAlert = readiness.model === "missing" && !model.downloading;
  const accessibilityAlert = readiness.accessibility === "missing";
  // The microphone step sits on Record itself; the other stages get the red dot.
  useEffect(() => {
    setRailBadge("dictate", "transcribe", modelAlert ? { alert: true } : null);
    setRailBadge(
      "dictate",
      "paste",
      accessibilityAlert ? { alert: true } : null
    );
  }, [modelAlert, accessibilityAlert, setRailBadge]);
  return { model, permissions, steps };
};
