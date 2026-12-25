import { cn } from "@ctrl-ui/react/lib/cn";
import { SkeletonBar } from "@/features/load-states/skeleton";

const TEXT_WIDTHS = ["w-[68%]", "w-[52%]", "w-[60%]", "w-[44%]"] as const;

/** A day of ListRows at their real height while entries load, so nothing moves when they land. */
export function LoadingEntries({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-3" role="status">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="type-row-label flex h-[1lh] items-center px-6"
      >
        <SkeletonBar className="h-2.5 w-16" />
      </div>
      <ul aria-hidden="true" className="flex flex-col">
        {TEXT_WIDTHS.map((width) => (
          <li className="flex items-start gap-3.5 px-6 py-3" key={width}>
            <SkeletonBar className="size-9 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
              <span className="flex h-[21px] items-center">
                <SkeletonBar className={cn("h-2.5", width)} />
              </span>
              <span className="flex h-[18px] items-center">
                <SkeletonBar className="h-2 w-28" />
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
