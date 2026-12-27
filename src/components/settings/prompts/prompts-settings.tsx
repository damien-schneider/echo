import { cn } from "@ctrl-ui/react/lib/cn";
import {
  NewPromptButton,
  PromptList,
  PromptListSkeleton,
} from "@/components/settings/prompts/prompt-list";
import { PromptLibraryError } from "@/features/prompts/prompt-library-error";
import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
import { SettingsSection } from "@/features/settings/settings-section";
import { useHasChanged } from "@/hooks/use-has-changed";

const PromptLibraryState = () => {
  const library = useFreshPromptLibrary();
  const arrived = useHasChanged(library.status);
  if (library.status === "loading") {
    return <PromptListSkeleton />;
  }
  if (library.status === "error") {
    return <PromptLibraryError detail={library.detail} />;
  }
  return (
    <div className={cn(arrived && "e-fade-in")}>
      <PromptList entries={library.data} />
    </div>
  );
};

export const PromptsSettings = () => (
  <div className="flex flex-col gap-3">
    <SettingsSection
      action={<NewPromptButton />}
      description="Instructions you write once and reuse on any text."
      title="Your prompts"
    />
    <PromptLibraryState />
  </div>
);
