import { Button } from "@ctrl-ui/react/ui/button";

// Starts the next page this far before the end comes into view, so scrolling rarely waits.
const AHEAD = "800px 0px";

/** End of the shown entries: loads the next page when scrolled near, or on click. */
export function OlderEntries({ onShowMore }: { onShowMore: () => void }) {
  const watch = (node: HTMLDivElement | null) => {
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      (records) => {
        if (records.some((record) => record.isIntersecting)) {
          onShowMore();
        }
      },
      { rootMargin: AHEAD }
    );
    observer.observe(node);
    return () => observer.disconnect();
  };
  return (
    <div className="flex justify-center px-6 py-4" ref={watch}>
      <Button onClick={onShowMore} size="md" variant="ghost">
        Show older entries
      </Button>
    </div>
  );
}
