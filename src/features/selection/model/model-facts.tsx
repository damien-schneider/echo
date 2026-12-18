import { openUrl } from "@tauri-apps/plugin-opener";
import type { MouseEvent } from "react";
import type {
  LanguageSupport,
  PolishCatalogModel,
} from "@/components/settings/models/use-polish-catalog";
import { type Fact, FactList } from "@/features/settings/fact-list";
import { tellOnFailure } from "@/lib/async/report-failure";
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
  const { href } = event.currentTarget;
  tellOnFailure(() => openUrl(href), "open the documentation");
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
  const facts: Fact[] = [
    { name: "On disk", value: formatModelSize(model.download_size_mb) },
    {
      name: "In memory",
      value: model.memory_mb
        ? `${formatModelSize(model.memory_mb)} while it runs`
        : "Not measured",
    },
    { name: "Languages", value: <LanguagesFact support={model.languages} /> },
    { name: "Voice commands", value: voiceCommandsFact(model, models) },
  ];
  return <FactList facts={facts} label={`${model.name} facts`} />;
}
