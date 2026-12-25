import type { ReactNode } from "react";
import { CleanUpPage } from "@/features/dictate/clean-up/clean-up-page";
import { FixWordsPage } from "@/features/dictate/fix-words/fix-words-page";
import { PastePage } from "@/features/dictate/paste/paste-page";
import { RecordPage } from "@/features/dictate/record/record-page";
import { DictateSetupSteps } from "@/features/dictate/setup/setup-state";
import { useSetupState } from "@/features/dictate/setup/use-setup-state";
import { TranscribePage } from "@/features/dictate/transcribe/transcribe-page";
import { useDictateRailBadges } from "@/features/dictate/use-dictate-rail-badges";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

const DICTATE_PAGES: Record<SubPageId<"dictate">, () => ReactNode> = {
  record: () => <RecordPage />,
  transcribe: () => <TranscribePage />,
  "fix-words": () => <FixWordsPage />,
  "clean-up": () => <CleanUpPage />,
  paste: () => <PastePage />,
};

export function DictateTab() {
  const page = useActivePage("dictate");
  const setup = useSetupState();
  useDictateRailBadges();
  // Until Echo can dictate, Record (the first stage) walks through what is missing.
  const showsSetup = page === "record" && setup.steps.length > 0;
  return (
    <TabPage contentKey={showsSetup ? "setup" : page} tab="dictate">
      {showsSetup ? <DictateSetupSteps setup={setup} /> : DICTATE_PAGES[page]()}
    </TabPage>
  );
}
