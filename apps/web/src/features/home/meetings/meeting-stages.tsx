import { Island, IslandButton } from "@/components/product/island";
import { DotIcon } from "@/components/ui/dot-icon";
import { SpeakerLanes } from "@/features/home/meetings/speaker-lanes";
import { cn } from "@/lib/cn";

const stageClass = "rounded-[24px] bg-surface shadow-stage";

export function StartStage() {
  return (
    <div
      aria-label="The island counting a running meeting, above two recording lanes for your mic and the call"
      className={cn(stageClass, "relative h-[280px] overflow-hidden")}
      role="img"
    >
      <Island className="mx-auto flex h-11 w-[310px] items-center gap-2.5 px-2.5">
        <span className="size-[7px] rounded-full bg-rec shadow-rec" />
        <span className="flex-1 font-medium font-mono text-[13px] text-fg-1">
          12:48
        </span>
        <IslandButton glyph="minus" tone="ghost" />
        <span className="flex h-7 items-center gap-1.5 rounded-full bg-linear-to-b from-raised-hi to-raised px-[11px] font-medium text-[12.5px] text-fg-1 shadow-raised">
          <DotIcon className="size-[13px]" glyph="stop" />
          Stop
        </span>
      </Island>
      <div className="absolute inset-x-5 top-[100px] sm:inset-x-16">
        <SpeakerLanes />
      </div>
    </div>
  );
}

const liveLines = [
  {
    said: "If we move the launch to Monday, Northwind can join the review.",
    speaker: "Speaker",
    stamp: "12:31",
  },
  {
    said: "Monday works. I'll send Northwind the invite today.",
    speaker: "Guest",
    stamp: "12:39",
  },
  {
    said: "Then the pricing copy has to be final by Friday.",
    speaker: "Guest",
    stamp: "12:44",
  },
] as const;

function TranscriptLine({
  isLive = false,
  said,
  speaker,
  stamp,
}: {
  isLive?: boolean;
  said: string;
  speaker: string;
  stamp: string;
}) {
  return (
    <li className="flex gap-4">
      <span className="flex w-[84px] shrink-0 items-center gap-2 self-start pt-[7px]">
        <span
          className={cn(
            "size-[7px] rounded-full",
            isLive ? "bg-lit shadow-glow" : "bg-fg-3"
          )}
        />
        <span
          className={cn(
            "font-medium text-[13px]",
            isLive ? "text-fg-1" : "text-fg-2"
          )}
        >
          {speaker}
        </span>
      </span>
      <p
        className={cn(
          "flex-1 text-[15px] leading-[1.5] sm:text-[17px]",
          isLive ? "text-fg-1" : "text-fg-2"
        )}
      >
        {said}
        {isLive && (
          <span className="ml-0.5 inline-block h-5 w-0.5 animate-caret rounded-[1px] bg-lit align-[-4px] shadow-glow" />
        )}
      </p>
      <span className="hidden pt-[5px] font-mono text-[12px] text-fg-4 sm:block">
        {stamp}
      </span>
    </li>
  );
}

export function LiveStage() {
  return (
    <div
      className={cn(stageClass, "flex flex-col gap-7 px-5 pt-7 pb-10 sm:px-10")}
    >
      <div className="flex items-center gap-2.5">
        <span className="size-2 rounded-full bg-rec shadow-rec" />
        <span className="flex-1 font-semibold text-[15px] text-fg-1">
          Launch review
        </span>
        <span className="font-medium font-mono text-[13px] text-fg-1">
          12:48
        </span>
      </div>
      <ul
        aria-label="Live transcript example"
        className="flex flex-col gap-[18px]"
      >
        {liveLines.map((line) => (
          <TranscriptLine key={line.stamp} {...line} />
        ))}
        <TranscriptLine
          isLive
          said="Tom, can you take the pricing copy"
          speaker="Speaker"
          stamp="12:48"
        />
      </ul>
    </div>
  );
}
