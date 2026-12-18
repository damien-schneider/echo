import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";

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
