import { stepsSummary, takesText } from "@/features/tools/packs/tool-packs";
import type { OwnToolPack } from "@/lib/types";

/// Echo runs a tool named outright, so choosing one only has to write its name.
export const toolChoices = (packs: OwnToolPack[], hasSelection: boolean) =>
  packs
    .filter((pack) => pack.enabled)
    .flatMap((pack) => pack.tools)
    .map((tool) => {
      const name = tool.name.trim();
      const waitsForWords = takesText(tool) && !hasSelection;
      return {
        detail: stepsSummary(tool.steps),
        label: name,
        message: waitsForWords ? `${name}: ` : name,
        sendsAtOnce: !waitsForWords,
        value: `tool-${tool.id}`,
      };
    });

export type ToolChoice = ReturnType<typeof toolChoices>[number];
