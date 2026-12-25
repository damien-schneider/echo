import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import {
  EditPromptButton,
  NewPromptButton,
  useOpenPromptEditor,
} from "@/components/settings/prompts/prompt-list";
import {
  SurfaceDots,
  SurfaceDotsSkeleton,
} from "@/components/settings/prompts/surface-chips";
import { useSurfacePromptRefs } from "@/components/settings/prompts/use-prompt-actions";
import { SkeletonLine } from "@/features/load-states/skeleton";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { PromptLibraryError } from "@/features/prompts/prompt-library-error";
import {
  type PromptEntry,
  usePromptLibraryStore,
} from "@/features/prompts/prompt-library-store";
import {
  type SurfacePromptRefs,
  surfacesUsing,
} from "@/features/prompts/prompt-surfaces";
import { SettingsSection } from "@/features/settings/settings-section";
import { useHasChanged } from "@/hooks/use-has-changed";
import { dataOr, type Load } from "@/lib/async/load-state";
import type { PolishStatus } from "@/lib/types";

const MODEL_STATE_TEXT: Record<PolishStatus["state"], string> = {
  downloading: "Downloading…",
  loading: "Loading…",
  not_downloaded: "Not downloaded yet",
  preparing: "Preparing…",
  ready: "Ready",
  repair: "Needs repair",
  verifying: "Verifying model files…",
};

interface SummaryRowProps {
  action: ReactNode;
  description: ReactNode;
  glyph: DotGlyphName;
  title: ReactNode;
}

function SummaryRow({ action, description, glyph, title }: SummaryRowProps) {
  return (
    <li className="flex items-center gap-3.5 px-2.5 py-3">
      <span className="flex h-8 w-5 shrink-0 items-center justify-center text-e-fg-2">
        <DotIcon name={glyph} size={15} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <span className="type-row-label font-semibold text-e-fg-1">
          {title}
        </span>
        {description}
      </div>
      {action}
    </li>
  );
}

/** The in-use rows at their real height: settings already say how many prompts the keys use. */
const LoadingPromptRows = ({ ids }: { ids: readonly string[] }) =>
  ids.map((id) => (
    <SummaryRow
      action={<span className="size-7 shrink-0" />}
      description={<SurfaceDotsSkeleton />}
      glyph="sparkle"
      key={id}
      title={<SkeletonLine bar="h-2.5 w-24" type="type-row-label" />}
    />
  ));

const promptsInUse = (library: Load<PromptEntry[]>, refs: SurfacePromptRefs) =>
  dataOr(library, [])
    .map((entry) => ({ entry, surfaces: surfacesUsing(entry.id, refs) }))
    .filter(({ surfaces }) => surfaces.length > 0);

export function PromptsSummary() {
  const library = usePromptLibraryStore((state) => state.library);
  const refs = useSurfacePromptRefs();
  const openEditor = useOpenPromptEditor();
  const arrived = useHasChanged(library.status);
  const promptIdsInUse = [
    ...new Set(Object.values(refs).filter((id) => id !== null)),
  ];
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={<NewPromptButton />}
        description="The prompts your keys and dictation run."
        title="Your prompts"
      />
      {library.status === "error" ? (
        <PromptLibraryError detail={library.detail} />
      ) : null}
      {library.status === "loading" ? (
        <p className="sr-only" role="status">
          Loading prompts…
        </p>
      ) : null}
      <ul
        aria-busy={library.status === "loading"}
        aria-label="Prompts in use"
        className={cn(
          "settings-panel flex flex-col empty:hidden",
          arrived && "e-fade-in"
        )}
      >
        {library.status === "loading" ? (
          <LoadingPromptRows ids={promptIdsInUse} />
        ) : null}
        {promptsInUse(library, refs).map(({ entry, surfaces }) => (
          <SummaryRow
            action={<EditPromptButton entry={entry} onOpen={openEditor} />}
            description={<SurfaceDots surfaces={surfaces} />}
            glyph="sparkle"
            key={entry.id}
            title={entry.name}
          />
        ))}
      </ul>
    </div>
  );
}

export function LanguageModelSummary() {
  const { status } = usePolishModel();
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection title="Language model" />
      <ul aria-label="Language model" className="settings-panel flex flex-col">
        <SummaryRow
          action={<ChooseLanguageModelButton />}
          description={
            <span className="type-row-desc text-e-fg-3">
              {MODEL_STATE_TEXT[status.state]}
            </span>
          }
          glyph="cube"
          title={status.model?.name ?? "Language model"}
        />
      </ul>
    </div>
  );
}
