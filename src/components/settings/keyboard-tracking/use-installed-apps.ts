import { z } from "zod";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { dataOr } from "@/lib/async/load-state";

const InstalledAppsSchema = z
  .array(z.tuple([z.string(), z.string()]))
  .transform((apps) => apps.map(([name, bundleId]) => ({ bundleId, name })));

export type InstalledApp = z.infer<typeof InstalledAppsSchema>[number];

const NO_APPS: InstalledApp[] = [];

/** Apps Echo can skip, minus those already skipped, and names for skipped bundle IDs. */
export const useInstalledApps = (skippedBundleIds: string[]) => {
  const { load } = useInvokeOnce("get_installed_apps", InstalledAppsSchema);
  const apps = dataOr(load, NO_APPS);
  return {
    choices: apps.filter((app) => !skippedBundleIds.includes(app.bundleId)),
    nameOf: (bundleId: string) =>
      apps.find((app) => app.bundleId === bundleId)?.name ?? bundleId,
    status: load.status,
  };
};
