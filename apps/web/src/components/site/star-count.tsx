import { cn } from "@ctrl-ui/react/lib/cn";
import { useGithubData } from "@/hooks/use-github-data";
import { formatStars } from "@/lib/github-release";

// Holds its width while GitHub answers, and after a failed request, so the buttons around it never jump.
export function StarCount({ className }: { className?: string }) {
  const { stars } = useGithubData();
  return (
    <span
      aria-hidden={stars === null}
      className={cn(
        "inline-block min-w-[4ch] font-medium font-mono text-e-fg-3 tabular-nums transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
        stars === null && "opacity-0",
        className
      )}
    >
      <span aria-hidden="true">★ </span>
      {stars === null ? "0.0K" : formatStars(stars)}
      <span className="sr-only"> stars on GitHub</span>
    </span>
  );
}
