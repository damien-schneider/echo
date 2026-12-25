import { DictionaryEditor } from "@/components/settings/cleanup/dictionary-editor";
import { CustomWords } from "@/components/settings/custom-words";

export function FixWordsPage() {
  return (
    <>
      <CustomWords />
      <DictionaryEditor />
    </>
  );
}
