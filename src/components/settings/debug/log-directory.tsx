import { RevealFolderButton } from "@/features/general/controls/reveal-folder-button";
import {
  folderDescription,
  useFolderPath,
} from "@/features/general/controls/use-folder-path";
import { SettingRow } from "@/features/settings/setting-row";

export const LogDirectory = () => {
  const folder = useFolderPath("get_log_dir_path");
  return (
    <SettingRow description={folderDescription(folder)} title="Log folder">
      <RevealFolderButton
        command="open_log_dir"
        disabled={folder.status !== "ready"}
      />
    </SettingRow>
  );
};
