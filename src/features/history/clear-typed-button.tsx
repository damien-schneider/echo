import { ConfirmButton } from "@/components/ui/confirm-button";
import { clearInputEntries } from "@/features/history/feed/history-actions";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";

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
  if (!hasTyped) {
    return null;
  }
  return (
    <ConfirmButton
      confirmLabel="Click again to clear"
      label="Clear typed text"
      onConfirm={clearTyped}
    />
  );
}
