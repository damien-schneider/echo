import type { ReactNode } from "react";
import { KeyCombo } from "@/components/product/key-cap";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import {
  ChatStage,
  DictateStage,
  PolishStage,
} from "@/features/home/shortcuts/shortcut-stages";

interface ShortcutCardProps {
  description: string;
  keys: readonly string[];
  stage: ReactNode;
  stageLabel: string;
  title: string;
}

function ShortcutCard({
  description,
  keys,
  stage,
  stageLabel,
  title,
}: ShortcutCardProps) {
  return (
    <li className="flex flex-col">
      <div
        aria-label={stageLabel}
        className="relative h-[320px] overflow-hidden rounded-[24px] bg-surface shadow-stage"
        role="img"
      >
        {stage}
      </div>
      <div className="flex flex-col gap-2 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-[18px] text-fg-1 tracking-[-0.3px]">
            {title}
          </h3>
          <KeyCombo keys={keys} />
        </div>
        <p className="text-[14px] text-fg-2 leading-[1.55]">{description}</p>
      </div>
    </li>
  );
}

export function ShortcutsSection() {
  return (
    <SiteSection
      className="flex flex-col gap-14 pt-20 lg:gap-[72px] lg:pt-[120px]"
      id="dictation"
      labelledBy="shortcuts-title"
    >
      <SectionHead
        id="shortcuts-title"
        lead="Echo has no window to switch to. A small island at the edge of your screen opens when you press a shortcut."
        muted="Nothing else to learn"
        title="Three shortcuts"
      />
      <ul className="grid gap-14 md:grid-cols-2 xl:grid-cols-3">
        <ShortcutCard
          description="Tap to start and stop, or hold while you talk. The island shows your words as you say them, then types them at the cursor."
          keys={["⌥", "Space"]}
          stage={<DictateStage />}
          stageLabel="The island listening while Echo types your sentence into Slack"
          title="Dictate"
        />
        <ShortcutCard
          description="Select text and press ⌥ 1. A local model rewrites it at the level you pick: Correct, Natural or Clear."
          keys={["⌥", "1"]}
          stage={<PolishStage />}
          stageLabel="Selected rambling text next to its polished version"
          title="Polish"
        />
        <ShortcutCard
          description="Ask about the selected text. Turn it into a list, a reply or a summary, with a model that runs on your computer."
          keys={["⌥", "2"]}
          stage={<ChatStage />}
          stageLabel="A chat about selected text that turns it into a checklist"
          title="Chat"
        />
      </ul>
    </SiteSection>
  );
}
