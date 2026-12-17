import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { z } from "zod";
import { ConfirmButton } from "@/features/general/controls/confirm-button";
import { SettingRow } from "@/features/settings/setting-row";
import { formatModelSize } from "@/lib/utils/format";

const LegacyFilesMbSchema = z.number().nonnegative().nullable();

const readLegacyFilesMb = async () =>
  LegacyFilesMbSchema.parse(await invoke<unknown>("get_legacy_model_files_mb"));

/** Models older Echo versions left behind; hidden once there are none. */
export const LegacyModelFiles = () => {
  const [sizeMb, setSizeMb] = useState<number | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let stopped = false;
    readLegacyFilesMb()
      .then((next) => {
        if (!stopped) {
          setSizeMb(next);
        }
      })
      .catch(() => undefined);
    return () => {
      stopped = true;
    };
  }, []);

  if (sizeMb === null) {
    return null;
  }
  const deleteFiles = async () => {
    setError(undefined);
    try {
      await invoke("delete_legacy_model_files");
      setSizeMb(await readLegacyFilesMb());
    } catch {
      setError("Couldn't delete them. Try again.");
    }
  };
  return (
    <SettingRow
      description={
        error ??
        "Models that earlier versions downloaded. This version never uses them."
      }
      title="Files from older versions"
    >
      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] text-e-fg-3">
          {formatModelSize(sizeMb)}
        </span>
        <ConfirmButton
          glyph="trash"
          label="Delete"
          onConfirm={deleteFiles}
          subject="files from older versions"
          variant="surface"
        />
      </div>
    </SettingRow>
  );
};
