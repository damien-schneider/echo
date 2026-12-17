import { DictionaryEditor } from "@/components/settings/cleanup/dictionary-editor";
import { CustomWords } from "@/components/settings/custom-words";
import { StagePanel } from "@/features/dictate/stage-panel";
import { ExampleText } from "@/features/settings/example-text";

const EXAMPLE_CHANGES = [
  { heard: "vox trail", wrote: "Voxtral" },
  { heard: "lea", wrote: "Léa" },
] as const;

/** Illustrative sentence: how your words change what Echo heard. */
const FixWordsExample = () => (
  <div className="flex flex-col gap-3.5">
    <ExampleText className="opacity-45" label="Heard">
      can you send the vox trail build to lea before standup tomorrow because
      she need it for test the island
    </ExampleText>
    <ExampleText emphasis="active" label="Fixed">
      can you send the Voxtral build to Léa before standup tomorrow because she
      need it for test the island
    </ExampleText>
    <ul className="flex flex-wrap gap-x-[22px] px-6">
      {EXAMPLE_CHANGES.map((change) => (
        <li className="flex h-[30px] items-center gap-2" key={change.heard}>
          <span className="text-[12.5px] text-e-fg-3">{change.heard}</span>
          <span aria-hidden="true" className="text-e-fg-4 text-xs">
            →
          </span>
          <span className="font-medium text-[12.5px] text-e-fg-1">
            {change.wrote}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

export function FixWordsPage() {
  return (
    <>
      <StagePanel spacing="loose">
        <FixWordsExample />
        <CustomWords />
      </StagePanel>
      <DictionaryEditor />
    </>
  );
}
