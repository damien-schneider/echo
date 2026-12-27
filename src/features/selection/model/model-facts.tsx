import type { MouseEvent } from "react";
import type {
  LanguageSupport,
  PolishCatalogModel,
} from "@/components/settings/models/use-polish-catalog";
import { type Fact, FactList } from "@/features/settings/fact-list";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import { tellOnFailure } from "@/lib/async/report-failure";
import { openPageLink } from "@/lib/open-page-link";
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

const toolsFact = (
  model: PolishCatalogModel,
  models: readonly PolishCatalogModel[]
) => {
  const toolModels = models.filter((entry) => entry.supports_voice_commands);
  if (!model.supports_voice_commands) {
    const [only] = toolModels;
    return only ? `Only with ${only.name}` : "Not supported";
  }
  return toolModels.length === 1 ? "Only this model" : "Supported";
};

const openSource = (event: MouseEvent<HTMLAnchorElement>) => {
  event.preventDefault();
  const { href } = event.currentTarget;
  tellOnFailure(() => openPageLink(href), "open the documentation");
};

function LanguagesFact({ support }: { support: LanguageSupport }) {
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
      title="Open the developer’s language documentation"
    >
      {languages}
    </a>
  );
}

interface ModelFactsProps {
  model: PolishCatalogModel;
  models: readonly PolishCatalogModel[];
}

export function ModelFacts({ model, models }: ModelFactsProps) {
  const { canRunVoiceCommands } = useSystemAbilities();
  const facts: Fact[] = [
    {
      name: "In memory",
      value: model.memory_mb
        ? `${formatModelSize(model.memory_mb)} while it runs`
        : "Not measured",
    },
    { name: "Languages", value: <LanguagesFact support={model.languages} /> },
    {
      // The models that run voice commands are the ones that run the Chat tools
      name: canRunVoiceCommands ? "Voice commands" : "Tools",
      value: toolsFact(model, models),
    },
  ];
  return <FactList facts={facts} label={`${model.name} facts`} />;
}
