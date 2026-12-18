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

/** Centered loading, empty or error message: visual, title, description, actions, footnote. */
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
        <h2 className="font-semibold text-[17px] text-e-fg-1 tracking-[-0.2px]">
          {title}
        </h2>
        {description ? (
          <p className="max-w-[440px] text-[13.5px] text-e-fg-3 leading-[1.45]">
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
        <p className="max-w-[420px] break-words font-mono text-[10.5px] text-e-fg-3">
          {detail}
        </p>
      ) : null}
    </div>
  );
}
