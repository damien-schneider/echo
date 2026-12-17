import {
  Island,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";
import { DotIcon } from "@/components/ui/dot-icon";
import { cn } from "@/lib/cn";

const waveformBars = [
  "h-1.5",
  "h-3",
  "h-5",
  "h-3.5",
  "h-2",
  "h-4",
  "h-2.5",
  "h-[5px]",
] as const;

export function DictateStage() {
  return (
    <>
      <Island className="mx-auto h-[50px] w-[221px]">
        <span className="absolute top-[13px] left-5 flex h-[22px] items-center gap-[3px]">
          {waveformBars.map((height) => (
            <span
              className={cn("w-[3px] rounded-full bg-fg-1", height)}
              key={height}
            />
          ))}
        </span>
        <IslandButton
          className="absolute top-2.5 right-[16px]"
          glyph="close"
          tone="raised"
        />
        <IslandLevelLine className="w-[121px]" />
      </Island>
      <div className="mx-5 mt-[82px] flex flex-col gap-2.5">
        <p className="flex items-center gap-1.5 text-[12px]">
          <span className="font-semibold text-fg-2">Slack</span>
          <span className="text-fg-3">#launch</span>
        </p>
        <p className="text-[14px] text-fg-1 leading-[1.5]">
          Let's move the launch to Monday at ten so Northwind can join.
        </p>
      </div>
    </>
  );
}

const polishLevels = ["Correct", "Natural", "Clear"] as const;

export function PolishStage() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-5 py-6">
      <span className="flex h-9 items-center gap-0.5 rounded-full bg-bg-deep p-1 shadow-well">
        {polishLevels.map((level) => (
          <span
            className={cn(
              "flex h-7 items-center rounded-full px-3.5 font-medium text-[13px] text-fg-3",
              level === "Natural" &&
                "bg-linear-to-b from-thumb-hi to-thumb font-semibold text-fg-1 shadow-thumb"
            )}
            key={level}
          >
            {level}
          </span>
        ))}
      </span>
      <div className="flex w-full flex-col gap-1.5 px-1 pt-1">
        <span className="font-medium text-[11px] text-fg-4">Selected</span>
        <p className="text-[14px] text-fg-3 leading-[1.5]">
          <span className="rounded-[3px] bg-fill-2 box-decoration-clone">
            so um i think we should move the launch to monday at like ten, if
            northwind can make it
          </span>
        </p>
      </div>
      <div className="flex w-full flex-col gap-1.5">
        <span className="font-medium text-[11px] text-fg-3">Polished</span>
        <p className="text-[14px] text-fg-1 leading-[1.5]">
          I think we should move the launch to Monday at 10, if Northwind can
          make it.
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

export function ChatStage() {
  return (
    <div className="flex h-full flex-col gap-2.5 p-4">
      <div className="flex items-center">
        <span className="flex h-7 flex-1 items-center">
          <span className="flex h-7 items-center gap-1.5 rounded-full bg-linear-to-b from-raised-hi to-raised pr-2 pl-[11px] font-medium text-[12.5px] text-fg-1 shadow-raised">
            Free chat
            <DotIcon className="size-3 text-fg-3" glyph="chevron-down" />
          </span>
        </span>
        <span className="font-medium font-mono text-[11px] text-fg-3">
          Qwen3 4B
        </span>
      </div>
      <div className="flex flex-col gap-[3px]">
        <span className="font-medium text-[11px] text-fg-3">Selected text</span>
        <p className="text-[12px] text-fg-2 leading-[1.45]">
          Q3 roadmap: ship meeting summaries, then offline speaker labels for
          Windows.
        </p>
      </div>
      <p className="flex h-[30px] items-center self-end rounded-full bg-fill-2 px-3 font-medium text-[12px] text-fg-1">
        Turn this into a checklist
      </p>
      <ul className="flex flex-col gap-1.5 px-1 py-0.5">
        {checklist.map((item) => (
          <li
            className="flex items-center gap-2 text-[12px] text-fg-1"
            key={item}
          >
            <span className="size-3 rounded-[3.5px] bg-fill-1 shadow-[inset_0_0_2px_var(--e-edge-strong)]" />
            {item}
          </li>
        ))}
      </ul>
      <p className="mt-auto flex h-9 items-center rounded-full bg-surface-hi pr-1 pl-3.5 text-[12px] text-fg-3 shadow-card">
        <span className="flex-1">Ask about this text</span>
        <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-b from-lit to-lit-low text-on-lit shadow-lit-soft">
          <DotIcon className="size-3" glyph="send" />
        </span>
      </p>
    </div>
  );
}
