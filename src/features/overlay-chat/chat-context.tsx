import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type {
  ChatContextEvent,
  ChatTextContext,
} from "@/features/overlay-controls/runtime/overlay-windows";
import { PendingDots } from "@/features/overlay-notification/activity/pending-dots";
import type { PolishModelProgress } from "@/features/polish/polish-model-state";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import type { PolishStatus } from "@/lib/types";
import { formatModelSize } from "@/lib/utils/format";

export interface BundledChatModel {
  download: () => Promise<void>;
  error?: string;
  progress?: PolishModelProgress;
  repair: () => Promise<void>;
  status: PolishStatus;
}
interface ChatReferenceProps {
  context: ChatTextContext | null;
  onRequestAccessibility: () => Promise<void>;
  state: ChatContextEvent["state"];
}
const STATUS_ROW_CLASS =
  "m-0 flex min-h-7 min-w-0 items-center gap-2.5 border-0 p-0 px-1 type-section-desc text-e-fg-2 leading-4";
const REFERENCE_WORDS = {
  clipboard: {
    checking: "Checking the clipboard…",
    label: "Clipboard text",
    missing: "No text on the clipboard",
  },
  selection: {
    checking: "Checking selected text…",
    label: "Selected text",
    missing: "No text selected",
  },
} as const satisfies Record<ChatTextContext["source"], object>;
type ReferenceWords = (typeof REFERENCE_WORDS)[ChatTextContext["source"]];
const LoadingChatReference = ({ words }: { words: ReferenceWords }) => (
  <output aria-label={`${words.label} context`} className={STATUS_ROW_CLASS}>
    <PendingDots />
    <span className="echo-chat-shimmer shimmer-text">{words.checking}</span>
  </output>
);
const AccessibilityChatReference = ({
  onRequestAccessibility,
}: Pick<ChatReferenceProps, "onRequestAccessibility">) => (
  <fieldset aria-label="Selected text context" className={STATUS_ROW_CLASS}>
    <DotIcon className="text-e-fg-1" name="warning" size={14} />
    <span className="min-w-0 flex-1 truncate text-e-fg-1">
      Echo needs Accessibility access to read selected text
    </span>
    <Button
      className="echo-chat-cta shrink-0"
      onClick={onRequestAccessibility}
      size="sm"
      type="button"
      variant="solid"
    >
      Allow access
    </Button>
  </fieldset>
);
const EmptyChatReference = ({ words }: { words: ReferenceWords }) => (
  <fieldset aria-label={`${words.label} context`} className={STATUS_ROW_CLASS}>
    <span className="echo-chat-quote-bar self-stretch" />
    <span className="text-e-fg-3">{words.missing}</span>
  </fieldset>
);
const SelectedChatReference = ({ context }: { context: ChatTextContext }) => {
  const { label } = REFERENCE_WORDS[context.source];
  return (
    <fieldset
      aria-label={`${label} context`}
      className="m-0 flex min-w-0 items-stretch gap-3 border-0 p-0"
    >
      <span className="echo-chat-quote-bar" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="echo-chat-tag">
          {context.rest === null ? label : `${label}, shortened`}
        </div>
        <blockquote className="type-label line-clamp-3 break-words text-e-fg-2 leading-[1.45] [overflow-wrap:anywhere]">
          {context.text}
        </blockquote>
      </div>
    </fieldset>
  );
};
export const ChatReference = ({
  context,
  onRequestAccessibility,
  state,
}: ChatReferenceProps) => {
  const { canReadSelections } = useSystemAbilities();
  const words = REFERENCE_WORDS[canReadSelections ? "selection" : "clipboard"];
  if (state === "loading") {
    return <LoadingChatReference words={words} />;
  }
  if (state === "permission_required") {
    return (
      <AccessibilityChatReference
        onRequestAccessibility={onRequestAccessibility}
      />
    );
  }
  return context === null ? (
    <EmptyChatReference words={words} />
  ) : (
    <SelectedChatReference context={context} />
  );
};
interface BundledModelSetupProps {
  model: BundledChatModel;
}
const bundledModelProgressLabel = (model: BundledChatModel) => {
  const { status, progress } = model;
  const name = status.model?.name ?? "the language model";
  const { state } = status;
  if (state !== "downloading" && state !== "verifying") {
    const verb = state === "loading" ? "Loading" : "Checking";
    return `${verb} ${name}…`;
  }
  const [verb, phase] =
    state === "downloading"
      ? ["Downloading", "download"]
      : ["Verifying", "verification"];
  const suffix =
    progress?.phase === phase ? `: ${Math.round(progress.percentage)}%` : "…";
  return `${verb} ${name}${suffix}`;
};
const DownloadBundledModel = ({
  download,
  error,
  status,
}: Pick<BundledChatModel, "download" | "error" | "status">) => {
  const { model } = status;
  const sizeMb = model?.download_size_mb;
  const downloadLabel =
    sizeMb && Number.isFinite(sizeMb) && sizeMb > 0
      ? `Download ${formatModelSize(sizeMb)}`
      : "Download model";
  return (
    <div className="echo-chat-callout flex min-w-0 items-center justify-between gap-3">
      {error ? (
        <span
          className="type-section-desc min-w-0 text-e-rec-text"
          role="alert"
        >
          {error}
        </span>
      ) : (
        <span className="echo-chat-tag min-w-0">
          {model
            ? `${model.name}, private on this device`
            : "Private on this device"}
        </span>
      )}
      <Button
        className="echo-chat-cta shrink-0"
        onClick={download}
        size="sm"
        type="button"
        variant="solid"
      >
        <DotIcon name="download" />
        {downloadLabel}
      </Button>
    </div>
  );
};
const RepairBundledModel = ({
  error,
  repair,
  status,
}: Pick<BundledChatModel, "error" | "repair" | "status">) => (
  <div
    className="echo-chat-callout flex min-w-0 items-center justify-between gap-3"
    role="alert"
  >
    <DotIcon className="text-e-fg-1" name="warning" size={14} />
    <span className="type-section-desc min-w-0 flex-1 truncate text-e-fg-1">
      {error ?? status.message}
    </span>
    <Button
      aria-label={`Repair ${status.model?.name ?? "language model"}`}
      className="echo-chat-cta shrink-0"
      onClick={repair}
      size="sm"
      type="button"
      variant="solid"
    >
      Repair
    </Button>
  </div>
);
export const BundledModelSetup = ({ model }: BundledModelSetupProps) => {
  if (model.status.state === "ready") {
    return null;
  }
  if (model.status.state === "not_downloaded") {
    return (
      <DownloadBundledModel
        download={model.download}
        error={model.error}
        status={model.status}
      />
    );
  }
  if (model.status.state === "repair") {
    return (
      <RepairBundledModel
        error={model.error}
        repair={model.repair}
        status={model.status}
      />
    );
  }
  return (
    <output className={STATUS_ROW_CLASS}>
      <PendingDots />
      <span className="echo-chat-shimmer shimmer-text">
        {bundledModelProgressLabel(model)}
      </span>
    </output>
  );
};
