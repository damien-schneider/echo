import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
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
  { text: "Asks whether a new version exists", title: "Update check" },
  { text: "Only the ones you pick, once each", title: "Model downloads" },
] as const;

const neverSent = [
  "Your voice and recordings",
  "Transcripts and history",
  "Meeting notes and summaries",
  "The text you select",
] as const;

function RegionLabel({ glyph, label }: { glyph: DotGlyphName; label: string }) {
  return (
    <p className="flex items-center gap-2 font-medium text-[13px] text-e-fg-2">
      <DotIcon name={glyph} size={14} />
      {label}
    </p>
  );
}

// Data travels from one local step to the next; nothing in the line leaves the row.
const flowTimings = [
  ["[animation-delay:0s]", "[animation-delay:-1.4s]"],
  ["[animation-delay:-0.5s]", "[animation-delay:-1.9s]"],
  ["[animation-delay:-1s]", "[animation-delay:-2.4s]"],
] as const;

function FlowLink({ timing }: { timing: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex items-center self-start pl-1.5 sm:flex-1 sm:self-auto sm:pl-0"
    >
      <span className="relative h-5 w-px bg-linear-to-b from-e-raised to-e-lit-track sm:h-px sm:flex-1 sm:bg-linear-to-r">
        <span
          className={cn(
            "absolute inset-0 hidden animate-flow justify-end sm:flex",
            timing
          )}
        >
          <span className="-my-0.5 size-[5px] rounded-full bg-e-lit shadow-[0_0_6px_var(--e-glow-3)] motion-reduce:invisible" />
        </span>
      </span>
      <span className="hidden size-[5px] rounded-full bg-e-lit opacity-70 shadow-[0_0_6px_var(--e-glow-3)] sm:block" />
    </span>
  );
}

function LocalFlows() {
  const { isInView, ref } = useInView<HTMLUListElement>();
  return (
    <ul
      className="flex flex-col gap-9"
      data-demo=""
      data-playing={isInView}
      ref={ref}
    >
      {localFlows.map((flow, position) => {
        const model = findModel(flow.modelId);
        const [toModel, toOutput] = flowTimings[position] ?? flowTimings[0];
        return (
          <li
            className="flex flex-col gap-2 text-[14px] sm:flex-row sm:items-center sm:gap-3.5"
            key={flow.input}
          >
            <span className="flex items-center gap-2 font-medium text-e-fg-1 sm:w-[140px]">
              <DotIcon className="text-e-fg-2" name={flow.glyph} size={15} />
              {flow.input}
            </span>
            <FlowLink timing={toModel} />
            <span className="flex items-center gap-2 font-medium text-e-fg-1 sm:w-[196px]">
              {model?.name}
              {model && (
                <span className="font-mono text-[11px] text-e-fg-3">
                  {formatMegabytes(model.megabytes)}
                </span>
              )}
            </span>
            <FlowLink timing={toOutput} />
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
        lead="You download each model once. After that, Echo goes online for two things only: checking for updates and downloading the models you pick."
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
                <span className="font-medium text-[14px] text-e-fg-1">
                  {reason.title}
                </span>
                <span className="text-[13px] text-e-fg-3 leading-[1.45]">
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
              <li className="text-[14px] text-e-fg-1" key={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SiteSection>
  );
}
