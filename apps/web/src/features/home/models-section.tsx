import { cn } from "@ctrl-ui/react/lib/cn";
import {
  type DotSegment,
  SegmentedDots,
  SizeGauge,
} from "@/components/product/unit-dots";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import {
  defaultMegabytes,
  dictationDefaultMegabytes,
  formatMegabytes,
  type ModelChoice,
  type ModelJob,
  modelJobs,
  totalDefaultMegabytes,
} from "@/data/models";

const gaugeSlots = 50;

const defaultSegments: DotSegment[] = modelJobs.map((job) => ({
  label: job.shortName,
  megabytes: defaultMegabytes(job),
  tone: "lit",
}));

function ModelRow({ model }: { model: ModelChoice }) {
  return (
    <li className="group/model grid grid-cols-[1fr_auto] items-center gap-x-8 gap-y-3 md:grid-cols-[320px_1fr_72px]">
      <div className="flex flex-col gap-1">
        <p className="flex items-center gap-2.5">
          <span className="type-copy-sm font-medium text-e-fg-1">
            {model.name}
          </span>
          {model.isDefault && (
            <span className="type-key font-medium text-e-lit">DEFAULT</span>
          )}
        </p>
        <p className="type-label text-e-fg-3 leading-[1.45]">{model.note}</p>
      </div>
      <SizeGauge
        className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto"
        segment={{
          megabytes: model.megabytes,
          tone: model.isDefault ? "lit" : "muted",
        }}
        slots={gaugeSlots}
      />
      <span
        className={cn(
          "type-mono text-right font-medium",
          model.isDefault ? "text-e-fg-1" : "text-e-fg-3"
        )}
      >
        {formatMegabytes(model.megabytes)}
      </span>
    </li>
  );
}

function JobGuide({ job }: { job: ModelJob }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h3 className="type-heading text-e-fg-1">{job.title}</h3>
        <p className="type-copy-sm max-w-[560px] text-e-fg-2">
          {job.description}
        </p>
      </div>
      <ul className="flex flex-col gap-5">
        {job.models.map((model) => (
          <ModelRow key={model.id} model={model} />
        ))}
      </ul>
    </div>
  );
}

export function ModelsSection() {
  return (
    <SiteSection
      className="flex flex-col gap-14"
      id="models"
      labelledBy="models-title"
    >
      <SectionHead
        id="models-title"
        lead="Each dot is 100 MB on your disk. Echo downloads a model only when you choose it. Switch any time in Dictate › Transcribe, Selection › Model and Meetings › Settings."
        muted="Sized before you download"
        title="A model for each job"
      />
      <div className="flex flex-col gap-[72px]">
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-1.5">
            <p className="type-display font-extrabold text-e-fg-1">
              {formatMegabytes(totalDefaultMegabytes)}
            </p>
            <p className="type-copy-sm max-w-[560px] text-e-fg-2">
              With every job at its default. Dictation alone needs{" "}
              {formatMegabytes(dictationDefaultMegabytes)}.
            </p>
          </div>
          <SegmentedDots segments={defaultSegments} />
          <ul className="flex flex-wrap gap-x-8 gap-y-2 lg:hidden">
            {defaultSegments.map((segment) => (
              <li className="type-label text-e-fg-2" key={segment.label}>
                {segment.label}{" "}
                <span className="type-mono font-medium text-e-fg-1">
                  {formatMegabytes(segment.megabytes)}
                </span>
              </li>
            ))}
          </ul>
        </div>
        {modelJobs.map((job) => (
          <JobGuide job={job} key={job.id} />
        ))}
      </div>
    </SiteSection>
  );
}
