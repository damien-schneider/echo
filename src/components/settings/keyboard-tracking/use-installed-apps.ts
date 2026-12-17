import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { z } from "zod";

const InstalledAppsSchema = z
  .array(z.tuple([z.string(), z.string()]))
  .transform((apps) => apps.map(([name, bundleId]) => ({ bundleId, name })));

export type InstalledApp = z.infer<typeof InstalledAppsSchema>[number];

type AppList =
  | { status: "loading" }
  | { status: "error" }
  | { apps: InstalledApp[]; status: "ready" };

/** Apps Echo can skip, minus those already skipped, and names for skipped bundle IDs. */
export const useInstalledApps = (skippedBundleIds: string[]) => {
  const [list, setList] = useState<AppList>({ status: "loading" });
  useEffect(() => {
    let stopped = false;
    invoke<unknown>("get_installed_apps")
      .then((payload) => {
        if (!stopped) {
          setList({
            apps: InstalledAppsSchema.parse(payload),
            status: "ready",
          });
        }
      })
      .catch(() => {
        if (!stopped) {
          setList({ status: "error" });
        }
      });
    return () => {
      stopped = true;
    };
  }, []);
  const apps = list.status === "ready" ? list.apps : [];
  const nameOf = (bundleId: string) =>
    apps.find((app) => app.bundleId === bundleId)?.name ?? bundleId;
  if (list.status !== "ready") {
    return { nameOf, status: list.status };
  }
  return {
    choices: apps.filter((app) => !skippedBundleIds.includes(app.bundleId)),
    nameOf,
    status: "ready" as const,
  };
};
