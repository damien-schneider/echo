import { cn } from "@ctrl-ui/react/lib/cn";

interface CaretProps {
  className?: string;
  isVisible?: boolean;
}

// The text cursor in product mocks: the wrapper fades, the bar blinks.
export function Caret({ className, isVisible = true }: CaretProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex transition-opacity duration-(--e-dur-1)",
        isVisible ? "opacity-100" : "opacity-0",
        className
      )}
    >
      <span className="h-full w-0.5 animate-caret rounded-[1px] bg-e-lit shadow-[0_0_6px_var(--e-glow-3)]" />
    </span>
  );
}
