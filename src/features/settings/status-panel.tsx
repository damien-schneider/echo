import type { ReactNode } from "react";

interface StatusPanelProps {
  actions?: ReactNode;
  description?: ReactNode;
  /** Mono footnote, e.g. the backend's error. */
  detail?: string;
  /** "alert" for failures, "status" for loading and empty pages. */
  role?: "alert" | "status";
  title: string;
  visual?: ReactNode;
}

export function StatusPanel({
  actions,
  description,
  detail,
  role,
  title,
  visual,
}: StatusPanelProps) {
  return (
    <div
      className="flex flex-col items-center gap-[18px] px-6 pt-16 pb-20 text-center"
      role={role}
    >
      {visual}
      <div className="flex flex-col items-center gap-1.5">
        <h2 className="type-title text-e-fg-1">{title}</h2>
        {description ? (
          <p className="type-row-label max-w-[440px] font-normal text-e-fg-3 leading-[1.45]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1.5">
          {actions}
        </div>
      ) : null}
      {detail ? (
        <p className="type-key max-w-[420px] break-words text-e-fg-3">
          {detail}
        </p>
      ) : null}
    </div>
  );
}
