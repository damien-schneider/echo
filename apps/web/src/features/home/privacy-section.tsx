import { formatMegabytes } from "@/components/product/unit-dots";
import { DotIcon } from "@/components/ui/dot-icon";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import { modelSize } from "@/data/models";
import type { DotGlyph } from "@/lib/dot-glyphs";

const localFlows = [
  {
    glyph: "microphone",
    input: "Your voice",
    model: "Whisper Medium",
    modelId: "whisper-medium",
    output: "Text at your cursor",
  },
  {
    glyph: "people",
    input: "Call audio",
    model: "Voxtral Realtime",
    modelId: "voxtral-realtime",
    output: "Meeting transcript",
  },
  {
    glyph: "letters",
    input: "Selected text",
    model: "Qwen3 4B",
    modelId: "qwen3-4b",
    output: "Polish, chat, summary",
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

function RegionLabel({ glyph, label }: { glyph: DotGlyph; label: string }) {
  return (
    <p className="flex items-center gap-2 font-medium text-[13px] text-fg-2">
      <DotIcon className="size-3.5" glyph={glyph} />
      {label}
    </p>
  );
}

function FlowLink() {
  return (
    <span
      aria-hidden="true"
      className="flex items-center self-start pl-1.5 sm:flex-1 sm:self-auto sm:pl-0"
    >
      <span className="h-5 w-px bg-linear-to-b from-raised to-lit-track sm:h-px sm:flex-1 sm:bg-linear-to-r" />
      <span className="hidden size-[5px] rounded-full bg-lit opacity-70 shadow-glow sm:block" />
    </span>
  );
}

function LocalFlows() {
  return (
    <ul className="flex flex-col gap-9">
      {localFlows.map((flow) => {
        const size = modelSize(flow.modelId);
        return (
          <li
            className="flex flex-col gap-2 text-[14px] sm:flex-row sm:items-center sm:gap-3.5"
            key={flow.input}
          >
            <span className="flex items-center gap-2 font-medium text-fg-1 sm:w-[140px]">
              <DotIcon className="size-[15px] text-fg-2" glyph={flow.glyph} />
              {flow.input}
            </span>
            <FlowLink />
            <span className="flex items-center gap-2 font-medium text-fg-1 sm:w-[196px]">
              {flow.model}
              {size && (
                <span className="font-mono text-[11px] text-fg-3">
                  {formatMegabytes(size)}
                </span>
              )}
            </span>
            <FlowLink />
            <span className="font-medium text-fg-1 sm:w-[170px]">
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
                <span className="font-medium text-[14px] text-fg-1">
                  {reason.title}
                </span>
                <span className="text-[13px] text-fg-3 leading-[1.45]">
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
              <li className="text-[14px] text-fg-1" key={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </SiteSection>
  );
}
