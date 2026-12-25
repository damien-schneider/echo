import { cn } from "@ctrl-ui/react/lib/cn";
import { useGithubData } from "@/hooks/use-github-data";
import { formatStars } from "@/lib/github-release";

// Grows from zero width once GitHub answers; the negative margin cancels the button gap while it is empty.
export function StarCount({ className }: { className?: string }) {
  const { stars } = useGithubData();
  return (
    <span
      aria-hidden={stars === null}
      className={cn(
        "-ms-(--cui-button-gap) grid transition-[grid-template-columns,opacity] duration-(--e-dur-2) ease-(--e-ease-out)",
        stars === null ? "grid-cols-[0fr] opacity-0" : "grid-cols-[1fr]",
        className
      )}
    >
      <span className="min-w-0 overflow-x-clip whitespace-nowrap ps-(--cui-button-gap) font-medium font-mono text-e-fg-3 tabular-nums">
        <span aria-hidden="true">★ </span>
        {stars === null ? null : formatStars(stars)}
        <span className="sr-only"> stars on GitHub</span>
      </span>
    </span>
  );
}
