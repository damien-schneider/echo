import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteInputGroup,
  AutocompleteItem,
  AutocompleteList,
} from "@ctrl-ui/react/ui/autocomplete";
import { Button } from "@ctrl-ui/react/ui/button";
import { InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { useState } from "react";
import {
  type InstalledApp,
  useInstalledApps,
} from "@/components/settings/keyboard-tracking/use-installed-apps";
import { DotIcon } from "@/components/ui/dot-icon";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const AddAppField = ({
  apps,
  disabled,
  onAdd,
}: {
  apps: ReturnType<typeof useInstalledApps>;
  disabled: boolean;
  onAdd: (app: InstalledApp) => void;
}) => {
  const [query, setQuery] = useState("");
  const emptyText =
    apps.status === "loading" ? "Loading apps…" : "No app found.";
  return (
    <Autocomplete
      disabled={disabled}
      items={apps.status === "ready" ? apps.choices : []}
      itemToStringValue={(app: InstalledApp) => app.name}
      onValueChange={setQuery}
      value={query}
    >
      <AutocompleteInputGroup className="h-[34px] w-[220px]">
        <InputGroupAddon>
          <DotIcon className="text-e-fg-3" name="search" size={14} />
        </InputGroupAddon>
        <AutocompleteInput aria-label="Add an app" placeholder="Add an app" />
      </AutocompleteInputGroup>
      <AutocompleteContent align="end">
        <AutocompleteEmpty>
          {apps.status === "error" ? "Couldn't list your apps." : emptyText}
        </AutocompleteEmpty>
        <AutocompleteList>
          {(app: InstalledApp) => (
            <AutocompleteItem
              key={app.bundleId}
              onClick={() => {
                onAdd(app);
                setQuery("");
              }}
              value={app}
            >
              {app.name}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
};

export const InputTrackingExcludedApps = () => {
  const excludedApps = useSetting("input_tracking_excluded_apps") ?? [];
  const isUpdating = useIsSettingUpdating("input_tracking_excluded_apps");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const apps = useInstalledApps(excludedApps);
  const save = (bundleIds: string[]) =>
    updateSetting("input_tracking_excluded_apps", bundleIds);
  return (
    <>
      <SettingRow
        description="Echo never saves what you type in them."
        title="Skip these apps"
      >
        <AddAppField
          apps={apps}
          disabled={isUpdating}
          onAdd={(app) => save([...excludedApps, app.bundleId])}
        />
      </SettingRow>
      {excludedApps.length > 0 ? (
        <ul
          aria-label="Skipped apps"
          className="flex flex-wrap gap-2 px-6 pb-2.5"
        >
          {excludedApps.map((bundleId) => {
            const name = apps.nameOf(bundleId);
            return (
              <li
                className="flex h-[30px] items-center gap-0.5 rounded-full bg-e-fill-1 pr-1 pl-3 text-[13px] text-e-fg-1"
                key={bundleId}
              >
                <span className="max-w-40 truncate">{name}</span>
                <Button
                  aria-label={`Stop skipping ${name}`}
                  disabled={isUpdating}
                  iconOnly
                  onClick={() =>
                    save(excludedApps.filter((id) => id !== bundleId))
                  }
                  size="sm"
                  variant="ghost"
                >
                  <DotIcon name="close" size={13} />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
};
