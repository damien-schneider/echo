import { Switch } from "@ctrl-ui/react/ui/switch";
import { InfoList, InfoRow } from "@/features/settings/setting-row";
import { packSwitched } from "@/features/tools/packs/tool-packs";
import type { BuiltinPack } from "@/lib/types";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

const BUILTIN_PACKS: readonly {
  examples: readonly string[];
  id: BuiltinPack;
  name: string;
}[] = [
  {
    examples: ["“Open Slack”", "“Show my downloads”"],
    id: "computer",
    name: "Apps and folders",
  },
  {
    examples: [
      "“Note: call Paul tomorrow”",
      "“What do my notes say about the visa?”",
    ],
    id: "notes",
    name: "Notes",
  },
  {
    examples: [
      "“What did I dictate about the budget?”",
      "“What did we decide in the last meeting?”",
    ],
    id: "your_words",
    name: "Dictations and meetings",
  },
  {
    examples: ["“15% of 240”", "“How many days until March 3?”"],
    id: "numbers",
    name: "Numbers and dates",
  },
  {
    examples: ["“Search the web for train times”", "“Open github.com”"],
    id: "web",
    name: "Web",
  },
];

const Examples = ({ sentences }: { sentences: readonly string[] }) => (
  <span className="flex flex-wrap gap-x-5 gap-y-0.5">
    {sentences.map((sentence) => (
      <span key={sentence}>{sentence}</span>
    ))}
  </span>
);

export const BuiltinPacks = ({ disabled }: { disabled: boolean }) => {
  const turnedOff = useSettingOrDefault("disabled_tool_packs");
  const isUpdating = useIsSettingUpdating("disabled_tool_packs");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <InfoList label="Built-in tools">
      {BUILTIN_PACKS.map(({ examples, id, name }) => (
        <InfoRow
          description={<Examples sentences={examples} />}
          disabled={disabled}
          key={id}
          title={name}
        >
          <Switch
            aria-label={name}
            checked={!(disabled || turnedOff.includes(id))}
            disabled={disabled || isUpdating}
            onCheckedChange={(isOn) =>
              updateSetting(
                "disabled_tool_packs",
                packSwitched(turnedOff, id, isOn)
              )
            }
          />
        </InfoRow>
      ))}
    </InfoList>
  );
};
