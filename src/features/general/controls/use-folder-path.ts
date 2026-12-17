import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { z } from "zod";
import { abbreviateHomePath } from "@/features/general/lib/display-path";

type FolderPath =
  | { status: "loading" }
  | { status: "error" }
  | { path: string; status: "ready" };

/** Reads a folder path from a Tauri command once, for display and copying. */
export const useFolderPath = (command: string) => {
  const [folder, setFolder] = useState<FolderPath>({ status: "loading" });
  useEffect(() => {
    let stopped = false;
    invoke<unknown>(command)
      .then((payload) => {
        if (!stopped) {
          setFolder({ path: z.string().parse(payload), status: "ready" });
        }
      })
      .catch(() => {
        if (!stopped) {
          setFolder({ status: "error" });
        }
      });
    return () => {
      stopped = true;
    };
  }, [command]);
  return folder;
};

export const folderDescription = (folder: FolderPath) => {
  if (folder.status === "loading") {
    return "Finding the folder…";
  }
  if (folder.status === "error") {
    return "Couldn't find the folder.";
  }
  return abbreviateHomePath(folder.path);
};
