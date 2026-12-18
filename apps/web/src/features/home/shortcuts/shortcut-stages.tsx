import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import { Fragment } from "react";
import { DotWaveform } from "@/components/product/dot-waveform";
import {
  FoldingIsland,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";
import { LiveLine, useStreamedWords } from "@/components/product/live-line";
import { MockButton } from "@/components/product/mock-button";
import { type StaggerWord, splitWords, staggerDelay } from "@/lib/stagger";

// Step 0 is each demo's resting frame; the keys light while the shortcut is held.
export const dictateSteps = [
  { id: "typed", ms: 2000 },
  { id: "idle", ms: 900 },
  { id: "pressed", ms: 400 },
  { id: "listening", ms: 2200 },
] as const;
type DictateStep = (typeof dictateSteps)[number]["id"];

export const polishSteps = [
  { id: "polished", ms: 2600 },
  { id: "selected", ms: 1300 },
  { id: "pressed", ms: 600 },
] as const;
type PolishStep = (typeof polishSteps)[number]["id"];

export const chatSteps = [
  { id: "answered", ms: 2800 },
  { id: "selected", ms: 1100 },
  { id: "pressed", ms: 500 },
  { id: "asked", ms: 900 },
] as const;
type ChatStep = (typeof chatSteps)[number]["id"];

const shown = (isShown: boolean, position = 0, count?: number) =>
  isShown
    ? cn("opacity-100 duration-(--e-dur-2)", staggerDelay(position, count))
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
      <span
        className={cn(
          "transition-opacity",
          shown(isShown, position, words.length)
        )}
      >
        {word.text}
      </span>
    </Fragment>
  ));
}

const dictatedWordMs = 170;

interface DictateStageProps {
  isPlaying: boolean;
  step: DictateStep;
}

// The island streams the sentence while you talk, then Echo types it into Slack.
export function DictateStage({ isPlaying, step }: DictateStageProps) {
  const heard = useStreamedWords({
    intervalMs: dictatedWordMs,
    isPlaying,
    isStreaming: step === "listening",
    words: typedMessage,
  });
  return (
    <>
      {/* Narrower than the card by the ears and the 24 px corners, so nothing is clipped at any width. */}
      <FoldingIsland
        className="mx-auto h-[50px] w-[min(221px,calc(100%-72px))]"
        isOpen={step !== "idle"}
      >
        <DotWaveform
          bars={6}
          className="absolute top-[13px] left-4"
          isLive={step === "listening"}
        />
        <LiveLine
          className="type-label absolute top-[13px] right-[52px] left-[60px] h-6"
          isStreaming={step === "listening"}
          words={step === "pressed" ? [] : heard}
        />
        <IslandButton
          className="absolute top-2.5 right-4"
          glyph="close"
          variant="surface"
        />
        <IslandLevelLine className="w-[121px]" />
      </FoldingIsland>
      <div className="mx-5 mt-[82px] flex flex-col gap-2.5">
        <p className="type-row-desc flex items-center gap-1.5">
          <span className="font-semibold text-e-fg-2">Slack</span>
          <span className="text-e-fg-3">#launch</span>
        </p>
        <p className="type-body-sm text-e-fg-1">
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
              "type-label flex h-7 items-center rounded-full px-3.5 font-medium text-e-fg-3",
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
        <span className="type-hint font-medium text-e-fg-3">Selected</span>
        <p className="type-body-sm text-e-fg-3">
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
        <span className="type-hint font-medium text-e-fg-3">Polished</span>
        <p className="type-body-sm text-e-fg-1">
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
          "type-row-desc flex h-[30px] items-center self-end rounded-full bg-e-fill-2 px-3 font-medium text-e-fg-1 transition-opacity",
          shown(isAsked)
        )}
      >
        Turn this into a checklist
      </p>
      <ul className="flex flex-col gap-1.5 px-1 py-0.5">
        {checklist.map((item, position) => (
          <li
            className={cn(
              "type-row-desc flex items-center gap-2 text-e-fg-1 transition-opacity",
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

// A 10 px inset keeps the 28 px pills concentric with the 24 px frame (24 - 10 = 14).
export function ChatStage({ step }: { step: ChatStep }) {
  return (
    <div className="flex h-full flex-col gap-2.5 p-2.5">
      <div className="flex h-7 items-center gap-2.5">
        <MockButton>
          Free chat
          <DotIcon className="text-e-fg-3" name="chevron-down" />
        </MockButton>
        <span className="type-time font-medium text-e-fg-3">Qwen3 4B</span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 px-1.5">
        <ChatSelection step={step} />
        <ChatAnswer step={step} />
      </div>
      {/* Stops short of the pause control, centred on the same line. */}
      <p className="type-row-desc mr-9 pointer-coarse:mr-10 flex h-7 items-center rounded-full bg-e-surface-hi pr-1 pl-3 text-e-fg-3 shadow-(--e-raised-shadow)">
        <span className="flex-1">Ask about this text</span>
        <span className="flex size-5 items-center justify-center rounded-full bg-linear-to-b from-e-lit to-e-lit-low text-e-on-lit shadow-[inset_0_-1px_0_var(--e-inset-1),0_0_8px_var(--e-glow-2)]">
          <DotIcon name="send" size={10} />
        </span>
      </p>
    </div>
  );
}

function ChatSelection({ step }: { step: ChatStep }) {
  return (
    <div className="flex flex-col gap-[3px]">
      <span className="type-hint font-medium text-e-fg-3">Selected text</span>
      <p
        className={cn(
          "type-row-desc rounded-[3px] transition-colors duration-(--e-dur-2)",
          step === "selected" || step === "pressed"
            ? "bg-e-fill-3 text-e-fg-1"
            : "text-e-fg-2"
        )}
      >
        Q3 roadmap: ship meeting summaries, then offline speaker labels for
        Windows.
      </p>
    </div>
  );
}
