import { SkeletonBar, SkeletonLine } from "@/features/load-states/skeleton";
import { SettingsSection } from "@/features/settings/settings-section";

interface ChoiceListSkeletonProps {
  description?: string;
  /** Read out while the rows load, e.g. "Loading language models…". */
  message: string;
  rows: readonly string[];
  title: string;
}

/** A ChoiceList whose rows still load, at their real height, so what sits below never moves. */
export function ChoiceListSkeleton({
  description,
  message,
  rows,
  title,
}: ChoiceListSkeletonProps) {
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection description={description} title={title} />
      <p className="sr-only" role="status">
        {message}
      </p>
      <ul aria-hidden="true" className="settings-panel flex flex-col gap-0.5">
        {rows.map((row) => (
          <li className="flex gap-3 px-2.5 py-3" key={row}>
            <SkeletonBar className="size-[18px] shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <SkeletonLine bar="h-2.5 w-24" type="type-row-label" />
              <SkeletonLine bar="h-2 w-[70%]" type="type-row-desc" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
