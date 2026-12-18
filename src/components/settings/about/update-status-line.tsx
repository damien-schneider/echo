import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import {
  type AboutUpdateView,
  aboutUpdateView,
} from "@/features/updates/about-update-view";
import { useUpdateStatus } from "@/features/updates/use-update-status";

const TONE_GLYPHS = {
  busy: "redo",
  error: "warning",
  muted: "info",
  news: "download",
  ok: "check",
} as const satisfies Record<AboutUpdateView["tone"], DotGlyphName>;

const TONE_CLASSES = {
  busy: "text-e-fg-2",
  error: "text-e-rec-text",
  muted: "text-e-fg-3",
  news: "text-e-fg-1",
  ok: "text-e-fg-1",
} as const satisfies Record<AboutUpdateView["tone"], string>;

export function UpdateStatusLine() {
  const { check, install, snapshot } = useUpdateStatus();
  const view = aboutUpdateView(snapshot);
  return (
    <div className="flex min-h-9 items-center gap-2.5 pt-1.5">
      <p
        aria-live="polite"
        className={cn(
          "type-label flex items-center gap-1.5 font-medium",
          TONE_CLASSES[view.tone]
        )}
        role={view.tone === "error" ? "alert" : "status"}
      >
        <DotIcon
          className={cn(view.tone === "busy" && "animate-spin")}
          name={TONE_GLYPHS[view.tone]}
          size={13}
        />
        {view.label}
      </p>
      {view.action && view.actionLabel ? (
        <Button
          onClick={view.action === "install" ? install : check}
          size="md"
          variant={view.action === "install" ? "solid" : "ghost"}
        >
          {view.action === "check" ? <DotIcon name="redo" size={15} /> : null}
          {view.actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
