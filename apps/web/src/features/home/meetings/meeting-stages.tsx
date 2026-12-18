import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import { DemoToggle, demoAttributes } from "@/components/motion/demo-toggle";
import { useProgressiveCount } from "@/components/motion/use-progressive-count";
import { useStage } from "@/components/motion/use-stage";
import { Caret } from "@/components/product/caret";
import { Island, IslandButton } from "@/components/product/island";
import { MockButton } from "@/components/product/mock-button";
import {
  meetingMinutes,
  SpeakerLanes,
} from "@/features/home/meetings/speaker-lanes";

export const stageClass =
  "rounded-[24px] bg-e-surface shadow-(--e-stage-shadow)";

// A 36 px control 6 px into a 24 px corner shares its centre.
export const stageToggleClass = "absolute right-1.5 bottom-1.5";

const startSteps = [
  { id: "recorded", ms: 2400 },
  { id: "recording", ms: 4600 },
] as const;

const minuteTickMs = 320;

function formatElapsed(minutes: number) {
  const whole = Math.floor(minutes);
  const seconds = Math.round((minutes - whole) * 60);
  return `${String(whole).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function StartStage() {
  const stage = useStage(startSteps);
  const ticks = useProgressiveCount({
    intervalMs: minuteTickMs,
    isActive: stage.id === "recording",
    isPlaying: stage.isPlaying,
    total: Math.ceil(meetingMinutes),
  });
  const elapsed =
    stage.id === "recording" ? Math.min(ticks, meetingMinutes) : meetingMinutes;
  return (
    <div className="relative" ref={stage.ref} {...demoAttributes(stage)}>
      <div
        aria-label="The island counting a running meeting, above two recording lanes for your mic and the call"
        className={cn(stageClass, "relative h-[280px] overflow-hidden")}
        role="img"
      >
        <Island className="mx-auto flex h-11 w-[calc(100%-112px)] max-w-[310px] items-center gap-2.5 px-2.5">
          <span className="size-[7px] rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
          <span className="flex-1 font-medium font-mono text-[13px] text-e-fg-1 tabular-nums">
            {formatElapsed(elapsed)}
          </span>
          <IslandButton glyph="minus" variant="ghost" />
          <MockButton>
            <DotIcon name="stop" />
            Stop
          </MockButton>
        </Island>
        <div className="absolute inset-x-5 top-[100px] sm:inset-x-16">
          <SpeakerLanes elapsed={elapsed} />
        </div>
      </div>
      <DemoToggle className={stageToggleClass} stage={stage} />
    </div>
  );
}

const liveLines = [
  {
    said: "If we move the launch to Monday, Northwind can join the review.",
    speaker: "You",
    stamp: "12:31",
  },
  {
    said: "Monday works. I’ll send Northwind the invite today.",
    speaker: "Speaker 1",
    stamp: "12:39",
  },
  {
    said: "Then the pricing copy has to be final by Friday.",
    speaker: "Speaker 2",
    stamp: "12:44",
  },
  {
    said: "Tom, can you take the pricing copy",
    speaker: "You",
    stamp: "12:48",
  },
] as const;

// Each step reveals one more line; "talking" is the full transcript with the live line typing.
const liveSteps = [
  { id: "talking", ms: 3200 },
  { id: "cleared", ms: 600 },
  { id: "line-1", ms: 1100 },
  { id: "line-2", ms: 1100 },
  { id: "line-3", ms: 1100 },
] as const;

type LiveStep = (typeof liveSteps)[number]["id"];

const linesShown: Record<LiveStep, number> = {
  cleared: 0,
  "line-1": 1,
  "line-2": 2,
  "line-3": 3,
  talking: 4,
};

interface TranscriptLineProps {
  isLive: boolean;
  isShown: boolean;
  said: string;
  speaker: string;
  stamp: string;
}

function TranscriptLine({
  isLive,
  isShown,
  said,
  speaker,
  stamp,
}: TranscriptLineProps) {
  return (
    <li
      className={cn(
        "flex gap-4 transition-opacity",
        isShown
          ? "opacity-100 duration-(--e-dur-3)"
          : "opacity-0 duration-(--e-dur-1)"
      )}
    >
      <span className="flex w-[84px] shrink-0 items-center gap-2 self-start pt-[7px]">
        <span
          className={cn(
            "size-[7px] rounded-full transition-colors duration-(--e-dur-2)",
            isLive ? "bg-e-lit shadow-[0_0_6px_var(--e-glow-3)]" : "bg-e-fg-3"
          )}
        />
        <span
          className={cn(
            "font-medium text-[13px]",
            isLive ? "text-e-fg-1" : "text-e-fg-2"
          )}
        >
          {speaker}
        </span>
      </span>
      <p
        className={cn(
          "flex-1 text-[15px] leading-[1.5] sm:text-[17px]",
          isLive ? "text-e-fg-1" : "text-e-fg-2"
        )}
      >
        {said}
        <Caret className="ml-0.5 h-5 align-[-4px]" isVisible={isLive} />
      </p>
      <span className="hidden pt-[5px] font-mono text-[12px] text-e-fg-3 sm:block">
        {stamp}
      </span>
    </li>
  );
}

export function LiveStage() {
  const stage = useStage(liveSteps);
  const shown = linesShown[stage.id];
  const latest = liveLines[Math.max(0, shown - 1)] ?? liveLines[0];
  return (
    <div className="relative" ref={stage.ref} {...demoAttributes(stage)}>
      <div
        className={cn(
          stageClass,
          "flex flex-col gap-7 px-5 pt-7 pb-12 sm:px-10"
        )}
      >
        <div className="flex items-center gap-2.5">
          <span className="size-2 rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
          <span className="flex-1 font-semibold text-[15px] text-e-fg-1">
            Launch review
          </span>
          <span className="font-medium font-mono text-[13px] text-e-fg-1 tabular-nums">
            {latest.stamp}
          </span>
        </div>
        <ul
          aria-label="Live transcript example"
          className="flex flex-col gap-[18px]"
        >
          {liveLines.map((line, position) => (
            <TranscriptLine
              isLive={position === shown - 1}
              isShown={position < shown}
              key={line.stamp}
              {...line}
            />
          ))}
        </ul>
      </div>
      <DemoToggle className={stageToggleClass} stage={stage} />
    </div>
  );
}
