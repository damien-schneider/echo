import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { clearInputEntries } from "@/features/history/feed/history-actions";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";

const clearTyped = async () => {
  if (await clearInputEntries()) {
    await useHistorySourcesStore.getState().reload("typed");
  }
};

/** Deletes every typed-text entry, on a second click. */
export function ClearTypedButton() {
  const hasTyped = useHistorySourcesStore(
    (state) => state.typed.status === "loaded" && state.typed.entries.length > 0
  );
  const confirmation = useSecondClickConfirmation();
  if (!hasTyped) {
    return null;
  }
  return (
    <Button
      disabled={confirmation.isRunning}
      onClick={() => confirmation.runOnSecondClick(clearTyped)}
      tone={confirmation.isAwaitingConfirmation ? "danger" : "neutral"}
      variant="ghost"
    >
      <DotIcon name="trash" />
      {confirmation.isAwaitingConfirmation
        ? "Click again to clear"
        : "Clear typed text"}
    </Button>
  );
}
