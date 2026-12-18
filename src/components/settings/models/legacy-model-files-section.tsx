import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { SettingRow } from "@/features/settings/setting-row";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { dataOr } from "@/lib/async/load-state";
import { tellOnFailure } from "@/lib/async/report-failure";
import { formatModelSize } from "@/lib/utils/format";

const LegacyFilesMbSchema = z.number().nonnegative().nullable();

/** Models older Echo versions left behind; hidden once there are none. */
export const LegacyModelFiles = () => {
  const { load, reload } = useInvokeOnce(
    "get_legacy_model_files_mb",
    LegacyFilesMbSchema
  );
  const sizeMb = dataOr(load, null);
  if (sizeMb === null) {
    return null;
  }
  const deleteFiles = async () => {
    if (
      await tellOnFailure(
        () => invoke("delete_legacy_model_files"),
        "delete the old files"
      )
    ) {
      reload();
    }
  };
  return (
    <SettingRow
      description="Models that earlier versions downloaded. This version never uses them."
      title="Files from older versions"
    >
      <div className="group/legacy flex items-center gap-3">
        {/* Steps aside while Delete asks for its second click and grows over it. */}
        <span className="font-mono text-[11px] text-e-fg-3 tabular-nums transition-opacity duration-(--e-dur-2) ease-(--e-ease-out) group-has-[[data-tone=danger]]/legacy:opacity-0">
          {formatModelSize(sizeMb)}
        </span>
        <div className="relative h-9 w-[104px]">
          <div className="absolute right-0">
            <ConfirmButton
              glyph="trash"
              label="Delete"
              onConfirm={deleteFiles}
              subject="files from older versions"
              variant="surface"
            />
          </div>
        </div>
      </div>
    </SettingRow>
  );
};
