import { openUrl } from "@tauri-apps/plugin-opener";
import type { MouseEvent, ReactNode } from "react";
import type {
  LanguageSupport,
  PolishCatalogModel,
} from "@/components/settings/models/use-polish-catalog";
import { formatModelSize } from "@/lib/utils/format";

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });

/** "119", "35+", "English, Chinese"; empty when the developer documents none. */
export const languagesShort = (support: LanguageSupport) => {
  if (support.kind === "undocumented") {
    return "";
  }
  if (support.kind === "listed") {
    return support.languages
      .map((code) => languageNames.of(code) ?? code)
      .join(", ");
  }
  return `${support.count}${support.at_least ? "+" : ""}`;
};

const voiceCommandsFact = (
  model: PolishCatalogModel,
  models: readonly PolishCatalogModel[]
) => {
  const voiceModels = models.filter((entry) => entry.supports_voice_commands);
  if (!model.supports_voice_commands) {
    const [only] = voiceModels;
    return only ? `Only with ${only.name}` : "Not supported";
  }
  return voiceModels.length === 1 ? "Only this model" : "Supported";
};

const openSource = (event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault();
  openUrl(event.currentTarget.href).catch((error: unknown) =>
    console.error("Failed to open language documentation:", error)
  );
};

/** Language count linked to the developer's documentation. */
const LanguagesFact = ({ support }: { support: LanguageSupport }) => {
  const languages = languagesShort(support);
  if (support.kind === "undocumented" || !languages) {
    return "Not documented";
  }
  return (
    <a
      className="underline decoration-e-fg-4 underline-offset-2 hover:decoration-current"
      href={support.source}
      onClick={openSource}
      rel="noopener noreferrer"
      target="_blank"
      title="Open the developer's language documentation"
    >
      {languages}
    </a>
  );
};

interface ModelFactsProps {
  model: PolishCatalogModel;
  models: readonly PolishCatalogModel[];
}

/** Footprint and abilities of the model in use. */
export function ModelFacts({ model, models }: ModelFactsProps) {
  const facts: { key: string; value: ReactNode }[] = [
    { key: "On disk", value: formatModelSize(model.download_size_mb) },
    {
      key: "In memory",
      value: model.memory_mb
        ? `${formatModelSize(model.memory_mb)} while it runs`
        : "Not measured",
    },
    { key: "Languages", value: <LanguagesFact support={model.languages} /> },
    { key: "Voice commands", value: voiceCommandsFact(model, models) },
  ];
  return (
    <dl
      aria-label={`${model.name} facts`}
      className="flex flex-wrap gap-x-10 gap-y-4 px-6"
    >
      {facts.map(({ key, value }) => (
        <div className="flex flex-col gap-1" key={key}>
          <dt className="type-caption text-e-fg-3">{key}</dt>
          <dd className="font-medium text-[13px] text-e-fg-1">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
