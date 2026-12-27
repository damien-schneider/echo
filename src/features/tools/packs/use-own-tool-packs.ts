import { invoke } from "@tauri-apps/api/core";
import { useToolEditorStore } from "@/features/tools/editor/tool-editor-store";
import {
  type ToolDraft,
  withoutPack,
  withoutTool,
  withPack,
  withTool,
} from "@/features/tools/packs/tool-packs";
import { tellOnFailure } from "@/lib/async/report-failure";
import type { OwnToolPack } from "@/lib/types";
import { SETTING_DEFAULTS } from "@/stores/settings/setting-defaults";
import { useSettingOrDefault, useSettingsStore } from "@/stores/settings-store";

const NEW_PACK_NAME = "My tools";

let lastSave: Promise<unknown> = Promise.resolve();

/** One after the other, each from what the one before saved: a rename and a click may come together. */
const changePacks = (change: (packs: OwnToolPack[]) => OwnToolPack[]) => {
  const save = async () => {
    const { refreshSettings, settings } = useSettingsStore.getState();
    const packs = settings?.own_tool_packs ?? SETTING_DEFAULTS.own_tool_packs;
    await invoke("change_own_tool_packs", { packs: change(packs) });
    await refreshSettings();
  };
  const saved = lastSave.then(save, save);
  lastSave = saved;
  return saved;
};

export const useOwnToolPacks = () => {
  const drop = useToolEditorStore((s) => s.drop);
  const start = useToolEditorStore((s) => s.start);
  const addPack = async () => {
    const pack: OwnToolPack = {
      enabled: true,
      id: crypto.randomUUID(),
      name: NEW_PACK_NAME,
      tools: [],
    };
    const isAdded = await tellOnFailure(
      () => changePacks((packs) => [...packs, pack]),
      "add the pack"
    );
    if (isAdded) {
      start(pack.id);
    }
  };
  return {
    addPack,
    changePack: (id: string, change: Parameters<typeof withPack>[2]) =>
      tellOnFailure(
        () => changePacks((packs) => withPack(packs, id, change)),
        "change the pack"
      ),
    packs: useSettingOrDefault("own_tool_packs"),
    removePack: async (id: string) => {
      await tellOnFailure(
        () => changePacks((packs) => withoutPack(packs, id)),
        "delete the pack"
      );
    },
    removeTool: async ({ packId, tool }: ToolDraft) => {
      const isRemoved = await tellOnFailure(
        () => changePacks((packs) => withoutTool(packs, tool.id)),
        "delete the tool"
      );
      if (isRemoved) {
        drop(tool.id, packId);
      }
    },
    /** Rejects with the backend's reason, for the editor to show in place. */
    saveTool: async ({ packId, tool }: ToolDraft) => {
      await changePacks((packs) => withTool(packs, packId, tool));
      drop(tool.id);
    },
  };
};
