import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { useInView } from "@/components/motion/use-in-view";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import { findModel, formatMegabytes } from "@/data/models";

// Each flow names the default model for that job, as the models section lists it.
const localFlows = [
  {
    glyph: "microphone",
    input: "Your voice",
    modelId: "whisper-medium",
    output: "Text at your cursor",
  },
  {
    glyph: "people",
    input: "Call audio",
    modelId: "sortformer",
    output: "Who said what",
  },
  {
    glyph: "letters",
    input: "Selected text",
    modelId: "qwen3-4b",
    output: "Polish, Chat, summaries",
  },
] as const;

const onlineReasons = [
  {
    text: "Checks for new versions, downloads them if you agree",
    title: "Updates",
  },
  { text: "Only the ones you pick, once each", title: "Model downloads" },
  { text: "Loaded when a Chat reply contains one", title: "Web images" },
] as const;

const neverSent = [
  "Your voice and recordings",
  "Transcripts and history",
  "Meeting notes and summaries",
  "The text you select",
] as const;

function RegionLabel({ glyph, label }: { glyph: DotGlyphName; label: string }) {
  return (
    <p className="type-label flex items-center gap-2 font-medium text-e-fg-2">
      <DotIcon name={glyph} size={14} />
      {label}
    </p>
  );
}

// Input to model first, then model to output, one row after another.
const flowDelays = [
  ["[animation-delay:0ms]", "[animation-delay:600ms]"],
  ["[animation-delay:150ms]", "[animation-delay:750ms]"],
  ["[animation-delay:300ms]", "[animation-delay:900ms]"],
] as const;

// One pass when the list first scrolls into view, then the bead rests at the end: no loop to pause.
function FlowLink({ delay, hasRun }: { delay: string; hasRun: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="relative flex items-center self-start pl-1.5 sm:flex-1 sm:self-auto sm:pl-0"
    >
      <span className="h-5 w-px bg-linear-to-b from-e-raised to-e-lit-track sm:h-px sm:flex-1 sm:bg-linear-to-r" />
      <span className="hidden w-[5px] sm:block" />
      <span
        className={cn(
          "absolute inset-0 hidden items-center justify-end sm:flex",
          hasRun ? cn("animate-flow-in", delay) : "opacity-0"
        )}
      >
        <span className="size-[5px] rounded-full bg-e-lit shadow-[0_0_6px_var(--e-glow-3)]" />
      </span>
    </span>
  );
}

function LocalFlows() {
  const { isInView, ref } = useInView<HTMLUListElement>();
  const [hasRun, setHasRun] = useState(false);
  if (isInView && !hasRun) {
    setHasRun(true);
  }
  return (
    <ul className="flex flex-col gap-9" ref={ref}>
      {localFlows.map((flow, position) => {
        const model = findModel(flow.modelId);
        const [toModel, toOutput] = flowDelays[position] ?? flowDelays[0];
        return (
          <li
            className="type-body-sm flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3.5"
            key={flow.input}
          >
            <span className="flex items-center gap-2 font-medium text-e-fg-1 sm:w-[140px]">
              <DotIcon className="text-e-fg-2" name={flow.glyph} size={15} />
              {flow.input}
            </span>
            <FlowLink delay={toModel} hasRun={hasRun} />
            <span className="flex items-center gap-2 font-medium text-e-fg-1 sm:w-[196px]">
              {model?.name}
              {model && (
                <span className="type-time text-e-fg-3">
                  {formatMegabytes(model.megabytes)}
                </span>
              )}
            </span>
            <FlowLink delay={toOutput} hasRun={hasRun} />
            <span className="font-medium text-e-fg-1 sm:w-[170px]">
              {flow.output}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function PrivacySection() {
  return (
    <SiteSection
      className="flex flex-col gap-14"
      id="privacy"
      labelledBy="privacy-title"
    >
      <SectionHead
        id="privacy-title"
        lead="You download each model once. After that, Echo goes online for updates, the models you pick and web images in Chat replies."
        muted="Every model runs locally"
        title="Your voice stays here"
      />
      <div className="flex flex-col gap-14">
        <div className="flex flex-col gap-10">
          <RegionLabel glyph="lock" label="On this computer" />
          <LocalFlows />
        </div>
        <div className="flex max-w-[560px] flex-col gap-3.5">
          <RegionLabel glyph="external" label="Goes online" />
          <ul className="flex flex-col gap-3.5">
            {onlineReasons.map((reason) => (
              <li className="flex flex-col gap-[3px]" key={reason.title}>
                <span className="type-body-sm font-medium text-e-fg-1">
                  {reason.title}
                </span>
                <span className="type-label text-e-fg-3 leading-[1.45]">
                  {reason.text}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-2.5">
            <RegionLabel glyph="close" label="Never sent" />
          </div>
          <ul className="flex flex-col gap-2">
            {neverSent.map((item) => (
              <li className="type-body-sm text-e-fg-1" key={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SiteSection>
  );
}
