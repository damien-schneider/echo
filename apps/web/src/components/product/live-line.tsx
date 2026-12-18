import { cn } from "@ctrl-ui/react/lib/cn";
import { useProgressiveCount } from "@/components/motion/use-progressive-count";
import type { StaggerWord } from "@/lib/stagger";

interface StreamedWordsOptions {
  intervalMs: number;
  isPlaying: boolean;
  isStreaming: boolean;
  words: readonly StaggerWord[];
}

// While streaming, words arrive one at a time; otherwise the whole line shows.
export function useStreamedWords({
  intervalMs,
  isPlaying,
  isStreaming,
  words,
}: StreamedWordsOptions) {
  const count = useProgressiveCount({
    intervalMs,
    isActive: isStreaming,
    isPlaying,
    total: words.length,
  });
  return isStreaming ? words.slice(0, count) : words;
}

interface LiveLineProps {
  className?: string;
  isStreaming: boolean;
  words: readonly StaggerWord[];
}

// The island's live line: a new word opens its own width, so the line glides left instead of jumping.
export function LiveLine({ className, isStreaming, words }: LiveLineProps) {
  return (
    <span
      className={cn(
        "relative flex items-center justify-end overflow-hidden whitespace-nowrap text-e-fg-1",
        className
      )}
    >
      {words.map((word, position) => (
        <span
          className={cn(
            "grid shrink-0 grid-cols-[1fr] transition-[grid-template-columns,opacity] duration-(--e-dur-2) ease-(--e-ease-out)",
            isStreaming && "starting:grid-cols-[0fr] starting:opacity-0"
          )}
          key={word.id}
        >
          <span
            className={cn(
              "min-w-0 overflow-x-clip",
              position > 0 && "ps-[0.28em]"
            )}
          >
            {word.text}
          </span>
        </span>
      ))}
      <span className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-15% from-e-island to-transparent" />
    </span>
  );
}
