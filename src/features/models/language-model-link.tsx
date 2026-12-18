import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { useNavigationStore } from "@/features/navigation/navigation-store";

/** Polish, Chat, Clean up and summaries share the language model chosen in Selection › Model. */
export const OPEN_LANGUAGE_MODEL_LABEL = "Choose model";

export const openLanguageModelPage = () =>
  useNavigationStore.getState().openPage("selection", "model");

/** The one way from any feature to Selection › Model. */
export function ChooseLanguageModelButton() {
  return (
    <Button onClick={openLanguageModelPage} size="md" variant="surface">
      <DotIcon name="wand" />
      {OPEN_LANGUAGE_MODEL_LABEL}
    </Button>
  );
}
