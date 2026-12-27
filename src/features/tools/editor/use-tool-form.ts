import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { useToolEditorStore } from "@/features/tools/editor/tool-editor-store";
import { readyTool, type ToolDraft } from "@/features/tools/packs/tool-packs";
import { useOwnToolPacks } from "@/features/tools/packs/use-own-tool-packs";
import { errorDetail } from "@/lib/async/error-detail";
import { couldnt } from "@/lib/copy";
import type { OwnTool } from "@/lib/types";

interface FormProblem {
  detail: string | undefined;
  title: string;
}

/** The backend names what is wrong with a tool; its words stand alone when it has some. */
const problemFrom = (error: unknown, action: string): FormProblem => {
  const title = couldnt(action);
  return { detail: errorDetail(error, title), title };
};

export const useToolForm = ({ packId, tool }: ToolDraft) => {
  const edit = useToolEditorStore((s) => s.edit);
  const { saveTool } = useOwnToolPacks();
  const [problem, setProblem] = useState<FormProblem | null>(null);
  const [running, setRunning] = useState<"save" | "try" | null>(null);
  const runAction = async (
    kind: "save" | "try",
    run: () => Promise<unknown>
  ) => {
    // the keys act whatever the buttons show, and twice would open everything twice
    if (running !== null) {
      return;
    }
    setProblem(null);
    setRunning(kind);
    try {
      await run();
    } catch (error) {
      setProblem(
        problemFrom(error, kind === "save" ? "save the tool" : "run the tool")
      );
    } finally {
      setRunning(null);
    }
  };
  return {
    change: (change: Partial<OwnTool>) => {
      setProblem(null);
      edit({ packId, tool: { ...tool, ...change } });
    },
    problem,
    running,
    save: () =>
      runAction("save", () => saveTool({ packId, tool: readyTool(tool) })),
    tryWith: (text: string) =>
      runAction("try", () =>
        invoke("try_own_tool", { text, tool: readyTool(tool) })
      ),
  };
};
