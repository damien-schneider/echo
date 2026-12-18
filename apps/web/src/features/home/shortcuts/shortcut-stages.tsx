import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import { Fragment } from "react";
import {
  type StaggerWord,
  splitWords,
  staggerDelay,
} from "@/components/motion/stagger";
import { DotWaveform } from "@/components/product/dot-waveform";
import {
  Island,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";
import { MockButton } from "@/components/product/mock-button";

// Step 0 is each demo's resting frame; the keys light while the shortcut is held.
export const dictateSteps = [
  { id: "typed", ms: 2000 },
  { id: "idle", ms: 900 },
  { id: "pressed", ms: 400 },
  { id: "listening", ms: 2200 },
] as const;
export type DictateStep = (typeof dictateSteps)[number]["id"];

export const polishSteps = [
  { id: "polished", ms: 2600 },
  { id: "selected", ms: 1300 },
  { id: "pressed", ms: 600 },
] as const;
export type PolishStep = (typeof polishSteps)[number]["id"];

export const chatSteps = [
  { id: "answered", ms: 2800 },
  { id: "selected", ms: 1100 },
  { id: "pressed", ms: 500 },
  { id: "asked", ms: 900 },
] as const;
export type ChatStep = (typeof chatSteps)[number]["id"];

const shown = (isShown: boolean, position = 0) =>
  isShown
    ? cn("opacity-100 duration-(--e-dur-2)", staggerDelay(position))
    : "opacity-0 duration-(--e-dur-1) ease-(--e-ease-in)";

const typedMessage = splitWords(
  "Let’s move the launch to Monday at ten so Northwind can join."
);

const polishedText = splitWords(
  "I think we should move the launch to Monday at 10, if Northwind can make it."
);

function Words({
  isShown,
  words,
}: {
  isShown: boolean;
  words: readonly StaggerWord[];
}) {
  return words.map((word, position) => (
    <Fragment key={word.id}>
      {position > 0 && " "}
      <span className={cn("transition-opacity", shown(isShown, position))}>
        {word.text}
      </span>
    </Fragment>
  ));
}

export function DictateStage({ step }: { step: DictateStep }) {
  const isOpen = step !== "idle";
  return (
    <>
      <Island
        className={cn(
          "mx-auto h-[50px] w-[221px] origin-top transition-[scale] duration-(--e-dur-3)",
          isOpen
            ? "scale-100 ease-(--e-ease-out)"
            : "scale-x-[0.3] scale-y-[0.1] ease-(--e-ease-in)"
        )}
      >
        <span
          className={cn("absolute inset-0 transition-opacity", shown(isOpen))}
        >
          <DotWaveform
            className="absolute top-[13px] left-5"
            isLive={step === "listening"}
          />
          <IslandButton
            className="absolute top-2.5 right-[16px]"
            glyph="close"
            variant="surface"
          />
          <IslandLevelLine className="w-[121px]" />
        </span>
      </Island>
      <div className="mx-5 mt-[82px] flex flex-col gap-2.5">
        <p className="flex items-center gap-1.5 text-[12px]">
          <span className="font-semibold text-e-fg-2">Slack</span>
          <span className="text-e-fg-3">#launch</span>
        </p>
        <p className="text-[14px] text-e-fg-1 leading-[1.5]">
          <Words isShown={step === "typed"} words={typedMessage} />
        </p>
      </div>
    </>
  );
}

const polishLevels = ["Correct", "Natural", "Clear"] as const;

export function PolishStage({ step }: { step: PolishStep }) {
  const isPolished = step === "polished";
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-5 py-6">
      <span className="flex h-9 items-center gap-0.5 rounded-full bg-e-bg-deep p-1 shadow-(--e-well-shadow)">
        {polishLevels.map((level) => (
          <span
            className={cn(
              "flex h-7 items-center rounded-full px-3.5 font-medium text-[13px] text-e-fg-3",
              level === "Natural" &&
                "bg-linear-to-b from-e-thumb-hi to-e-thumb font-semibold text-e-fg-1 shadow-(--e-thumb-shadow)"
            )}
            key={level}
          >
            {level}
          </span>
        ))}
      </span>
      <div className="flex w-full flex-col gap-1.5 px-1 pt-1">
        <span className="font-medium text-[11px] text-e-fg-3">Selected</span>
        <p className="text-[14px] text-e-fg-3 leading-[1.5]">
          <span
            className={cn(
              "rounded-[3px] box-decoration-clone transition-colors duration-(--e-dur-2)",
              isPolished ? "bg-e-fill-2" : "bg-e-fill-3 text-e-fg-1"
            )}
          >
            so um i think we should move the launch to monday at like ten, if
            northwind can make it
          </span>
        </p>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <span className="font-medium text-[11px] text-e-fg-3">Polished</span>
        <p className="text-[14px] text-e-fg-1 leading-[1.5]">
          <Words isShown={isPolished} words={polishedText} />
        </p>
      </div>
    </div>
  );
}

const checklist = [
  "Ship meeting summaries in Q3",
  "Add offline speaker labels",
  "Release both for Windows",
] as const;

function ChatAnswer({ step }: { step: ChatStep }) {
  const isAsked = step === "asked" || step === "answered";
  return (
    <>
      <p
        className={cn(
          "flex h-[30px] items-center self-end rounded-full bg-e-fill-2 px-3 font-medium text-[12px] text-e-fg-1 transition-opacity",
          shown(isAsked)
        )}
      >
        Turn this into a checklist
      </p>
      <ul className="flex flex-col gap-1.5 px-1 py-0.5">
        {checklist.map((item, position) => (
          <li
            className={cn(
              "flex items-center gap-2 text-[12px] text-e-fg-1 transition-opacity",
              shown(step === "answered", position * 2)
            )}
            key={item}
          >
            <span className="size-3 rounded-[3.5px] bg-e-fill-1 shadow-[inset_0_0_2px_var(--e-edge-strong)]" />
            {item}
          </li>
        ))}
      </ul>
    </>
  );
}

export function ChatStage({ step }: { step: ChatStep }) {
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex h-7 items-center gap-2.5">
        <MockButton>
          Free chat
          <DotIcon className="text-e-fg-3" name="chevron-down" />
        </MockButton>
        <span className="font-medium font-mono text-[11px] text-e-fg-3">
          Qwen3 4B
        </span>
      </div>
      <div className="flex flex-col gap-[3px]">
        <span className="font-medium text-[11px] text-e-fg-3">
          Selected text
        </span>
        <p
          className={cn(
            "rounded-[3px] text-[12px] leading-[1.45] transition-colors duration-(--e-dur-2)",
            step === "selected" || step === "pressed"
              ? "bg-e-fill-3 text-e-fg-1"
              : "text-e-fg-2"
          )}
        >
          Q3 roadmap: ship meeting summaries, then offline speaker labels for
          Windows.
        </p>
      </div>
      <ChatAnswer step={step} />
      <p className="mt-auto flex h-9 items-center rounded-full bg-e-surface-hi pr-1 pl-3.5 text-[12px] text-e-fg-3 shadow-(--e-card-shadow)">
        <span className="flex-1">Ask about this text</span>
        <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-b from-e-lit to-e-lit-low text-e-on-lit shadow-[inset_0_-1px_0_var(--e-inset-1),0_0_10px_var(--e-glow-2),0_0_32px_var(--e-glow-1)]">
          <DotIcon name="send" size={12} />
        </span>
      </p>
    </div>
  );
}
