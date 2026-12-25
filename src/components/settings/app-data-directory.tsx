import { useCopyToClipboard } from "@ctrl-ui/react/hooks/use-copy-to-clipboard";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  folderDescription,
  useFolderPath,
} from "@/features/general/controls/use-folder-path";
import { SettingRow } from "@/features/settings/setting-row";

export const AppDataDirectory = () => {
  const folder = useFolderPath("get_app_dir_path");
  const { status, handleCopy } = useCopyToClipboard({
    text: folder.status === "ready" ? folder.path : "",
  });
  const isCopied = status === "copied";
  return (
    <SettingRow description={folderDescription(folder)} title="App data folder">
      <Button
        aria-label={isCopied ? "Path copied" : "Copy the path"}
        disabled={folder.status !== "ready"}
        iconOnly
        onClick={handleCopy}
        size="md"
        title={isCopied ? "Copied" : "Copy the path"}
        variant="surface"
      >
        <DotIcon name={isCopied ? "check" : "copy"} size={15} />
      </Button>
    </SettingRow>
  );
};
