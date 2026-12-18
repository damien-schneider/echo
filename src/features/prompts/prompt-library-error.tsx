import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";

/** The prompt library failed to load, inside a section: say so and offer Try again. */
export function PromptLibraryError({ detail }: { detail?: string }) {
  const load = usePromptLibraryStore((state) => state.load);
  return (
    <div className="flex px-6">
      <CouldntLoad
        detail={detail}
        layout="inline"
        onRetry={() => load()}
        subject="your prompts"
      />
    </div>
  );
}
