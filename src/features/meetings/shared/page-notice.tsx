import type { ReactNode } from "react";

interface PageNoticeProps {
  action?: ReactNode;
  children?: ReactNode;
  title: string;
}

/** Loading, empty and error states of a meetings page. */
export const PageNotice = ({ action, children, title }: PageNoticeProps) => (
  <div className="flex flex-col items-start gap-3 px-6 py-2" role="status">
    <div className="flex flex-col gap-1">
      <p className="type-section-title text-e-fg-1">{title}</p>
      {children ? (
        <p className="type-section-desc text-e-fg-3">{children}</p>
      ) : null}
    </div>
    {action}
  </div>
);
