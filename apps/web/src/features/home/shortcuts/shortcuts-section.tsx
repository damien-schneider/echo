import { KeyCombo } from "@echo/ui/key-cap";
import type { ReactNode } from "react";
import { DemoToggle, demoAttributes } from "@/components/motion/demo-toggle";
import type { StageStep } from "@/components/motion/stage-state";
import { useStage } from "@/components/motion/use-stage";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import { defaultShortcuts, type ShortcutKeys } from "@/data/shortcuts";
import {
  ChatStage,
  chatSteps,
  DictateStage,
  dictateSteps,
  PolishStage,
  polishSteps,
} from "@/features/home/shortcuts/shortcut-stages";

interface ShortcutCardProps<TId extends string> {
  description: string;
  keys: ShortcutKeys;
  // Steps where the shortcut is held down; the keys light for them.
  pressedSteps: readonly TId[];
  renderStage: (step: TId) => ReactNode;
  stageLabel: string;
  steps: readonly [StageStep<TId>, ...StageStep<TId>[]];
  title: string;
}

function ShortcutCard<TId extends string>({
  description,
  keys,
  pressedSteps,
  renderStage,
  stageLabel,
  steps,
  title,
}: ShortcutCardProps<TId>) {
  const stage = useStage<TId, HTMLLIElement>(steps);
  const isPressed = pressedSteps.includes(stage.id);
  const press = () => pressedSteps[0] && stage.jumpTo(pressedSteps[0]);
  return (
    <li className="flex flex-col" ref={stage.ref} {...demoAttributes(stage)}>
      <div className="relative">
        <div
          aria-label={stageLabel}
          className="relative h-[320px] overflow-hidden rounded-[24px] bg-e-surface shadow-(--e-stage-shadow)"
          role="img"
        >
          {renderStage(stage.id)}
        </div>
        <DemoToggle className="absolute top-1.5 right-1.5" stage={stage} />
      </div>
      <div className="flex flex-col gap-2 pt-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold text-[18px] text-e-fg-1 tracking-[-0.3px]">
            {title}
          </h3>
          {/* Pressing or hovering the keys plays the shortcut in the stage above. */}
          <button
            aria-label={`Show ${title} in the example above`}
            className="-m-1.5 pointer-coarse:-m-2.5 cursor-pointer rounded-[10px] p-1.5 pointer-coarse:p-2.5 transition-[scale] active:scale-[0.97]"
            onClick={press}
            onPointerEnter={press}
            type="button"
          >
            <KeyCombo keys={keys.mac} state={isPressed ? "lit" : "idle"} />
          </button>
        </div>
        <p className="flex items-center gap-2 text-[13px] text-e-fg-3">
          Windows and Linux
          <KeyCombo keys={keys.pc} size="sm" />
        </p>
        <p className="text-[14px] text-e-fg-2 leading-[1.55]">{description}</p>
      </div>
    </li>
  );
}

export function ShortcutsSection() {
  return (
    <SiteSection
      className="flex flex-col gap-14 pt-20 lg:gap-[72px] lg:px-20 lg:pt-[120px] xl:px-40"
      id="dictation"
      labelledBy="shortcuts-title"
    >
      <SectionHead
        id="shortcuts-title"
        lead="Echo has no window to switch to. A small island at the edge of your screen opens when you press a shortcut. Press Shift twice to save the selected text for later."
        muted="Nothing else to learn"
        title="Three shortcuts"
      />
      <ul className="grid gap-14 lg:grid-cols-3 lg:gap-x-8">
        <ShortcutCard
          description="Tap to start and stop, or hold while you talk. The island shows your words as you say them, then types them at the cursor."
          keys={defaultShortcuts.dictate}
          pressedSteps={["pressed", "listening"]}
          renderStage={(step) => <DictateStage step={step} />}
          stageLabel="The island listening while Echo types your sentence into Slack"
          steps={dictateSteps}
          title="Dictate"
        />
        <ShortcutCard
          description="Select text and press the shortcut. A local language model rewrites it at the level you pick: Correct, Natural or Clear."
          keys={defaultShortcuts.polish}
          pressedSteps={["pressed"]}
          renderStage={(step) => <PolishStage step={step} />}
          stageLabel="Selected rambling text next to its polished version"
          steps={polishSteps}
          title="Polish"
        />
        <ShortcutCard
          description="Ask about the selected text. Turn it into a list, a reply or a summary, with a model that runs on your computer."
          keys={defaultShortcuts.chat}
          pressedSteps={["pressed"]}
          renderStage={(step) => <ChatStage step={step} />}
          stageLabel="A chat about selected text that turns it into a checklist"
          steps={chatSteps}
          title="Chat"
        />
      </ul>
    </SiteSection>
  );
}
