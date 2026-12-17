import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import { EditPromptButton } from "@/components/settings/prompts/prompt-list";
import { SurfaceDots } from "@/components/settings/prompts/surface-chips";
import { useSurfacePromptRefs } from "@/components/settings/prompts/use-prompt-actions";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { usePolishModel } from "@/features/polish/use-polish-model";
import {
  NEW_PROMPT_ID,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import { surfacesUsing } from "@/features/prompts/prompt-surfaces";
import { SettingsSection } from "@/features/settings/settings-section";
import type { PolishStatus } from "@/lib/types";
import { formatModelSize } from "@/lib/utils/format";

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
  title: string;
}

const SummaryRow = ({ action, description, glyph, title }: SummaryRowProps) => (
  <li className="flex items-center gap-3.5 px-[18px] py-3.5">
    <span className="flex h-8 w-5 shrink-0 items-center justify-center text-e-fg-2">
      <DotIcon name={glyph} size={15} />
    </span>
    <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
      <span className="font-semibold text-[13.5px] text-e-fg-1">{title}</span>
      {description}
    </div>
    {action}
  </li>
);

const useOpenPromptEditor = () => {
  const open = usePromptEditorStore((s) => s.open);
  const openPage = useNavigationStore((s) => s.openPage);
  return (id: string) => {
    open(id);
    openPage("selection", "prompts");
  };
};

/** Prompts that a key or dictation runs right now, with a way into the editor. */
export function PromptsSummary() {
  const library = usePromptLibraryStore((s) => s.library);
  const refs = useSurfacePromptRefs();
  const openEditor = useOpenPromptEditor();
  const inUse =
    library.status === "ready"
      ? library.entries
          .map((entry) => ({ entry, surfaces: surfacesUsing(entry.id, refs) }))
          .filter(({ surfaces }) => surfaces.length > 0)
      : [];
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          <Button onClick={() => openEditor(NEW_PROMPT_ID)} variant="surface">
            <DotIcon name="plus" />
            New prompt
          </Button>
        }
        description="The prompts your keys and dictation run."
        title="Your prompts"
      />
      {library.status === "ready" ? null : (
        <p className="type-row-desc px-6 text-e-fg-3" role="status">
          {library.status === "loading"
            ? "Loading prompts…"
            : `Couldn't load prompts: ${library.message}`}
        </p>
      )}
      <ul aria-label="Prompts in use" className="flex flex-col p-1.5">
        {inUse.map(({ entry, surfaces }) => (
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

/** The language model Polish and Chat run on, with a way to change it. */
export function RewritingModelSummary() {
  const { status } = usePolishModel();
  const openPage = useNavigationStore((s) => s.openPage);
  const model = status.model;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection title="Rewriting model" />
      <ul aria-label="Rewriting model" className="flex flex-col p-1.5">
        <SummaryRow
          action={
            <Button
              onClick={() => openPage("selection", "model")}
              size="sm"
              variant="ghost"
            >
              Change
            </Button>
          }
          description={
            <span className="type-row-desc text-e-fg-3">
              {model
                ? `${formatModelSize(model.download_size_mb)} on disk · ${MODEL_STATE_TEXT[status.state]}`
                : MODEL_STATE_TEXT[status.state]}
            </span>
          }
          glyph="cube"
          title={model?.name ?? "Language model"}
        />
      </ul>
    </div>
  );
}
