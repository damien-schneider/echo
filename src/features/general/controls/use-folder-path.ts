import { z } from "zod";
import { abbreviateHomePath } from "@/features/general/lib/display-path";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import type { Load } from "@/lib/async/load-state";
import { couldnt } from "@/lib/copy";

const FolderPathSchema = z.string();

/** Reads a folder path from a Tauri command once, for display and copying. */
export const useFolderPath = (command: string) =>
  useInvokeOnce(command, FolderPathSchema).load;

export const folderDescription = (folder: Load<string>) => {
  if (folder.status === "loading") {
    return "Finding the folder…";
  }
  if (folder.status === "error") {
    return couldnt("find the folder");
  }
  return abbreviateHomePath(folder.data);
};
