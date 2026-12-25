import { CopyAction } from "@/features/controls/copy-action";
import {
  folderDescription,
  useFolderPath,
} from "@/features/general/controls/use-folder-path";
import { SettingRow } from "@/features/settings/setting-row";

export const AppDataDirectory = () => {
  const folder = useFolderPath("get_app_dir_path");
  return (
    <SettingRow description={folderDescription(folder)} title="App data folder">
      <CopyAction
        disabled={folder.status !== "ready"}
        subject="the path"
        text={folder.status === "ready" ? folder.data : ""}
        variant="surface"
      />
    </SettingRow>
  );
};
