import { cn } from "@/lib/cn";

interface KeyCapProps {
  children: string;
  className?: string;
  label?: string;
}

export function KeyCap({ children, className, label }: KeyCapProps) {
  return (
    <kbd
      aria-label={label}
      className={cn(
        "inline-flex h-6 min-w-6 items-center justify-center rounded-md border border-edge bg-linear-to-b from-surface-top to-surface-hi px-2 font-grotesk font-medium text-[12px] text-fg-1 shadow-key",
        className
      )}
    >
      {children}
    </kbd>
  );
}

export function KeyCombo({ keys }: { keys: readonly string[] }) {
  const pressCounts = new Map<string, number>();
  return (
    <span className="flex items-center gap-1">
      {keys.map((key) => {
        const press = (pressCounts.get(key) ?? 0) + 1;
        pressCounts.set(key, press);
        return <KeyCap key={`${key}-${press}`}>{key}</KeyCap>;
      })}
    </span>
  );
}
