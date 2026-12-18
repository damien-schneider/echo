import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

interface DownloadCtaProps {
  className?: string;
  footer?: ReactNode;
  text?: string;
  title?: string;
}

export function DownloadCta({
  className,
  footer,
  text = "Free and open source for macOS, Windows and Linux. No account, no tracking, no cloud.",
  title = "Try Echo",
}: DownloadCtaProps) {
  return (
    <aside
      className={cn(
        "flex flex-col items-center gap-4 rounded-[32px] bg-e-surface px-6 py-12 text-center shadow-(--e-card-shadow) sm:px-10",
        className
      )}
    >
      <h2 className="font-dot font-extrabold text-[28px] text-e-fg-1 leading-[1.2] sm:text-[32px]">
        {title}
      </h2>
      <p className="max-w-[440px] text-[15px] text-e-fg-2 leading-[1.6]">
        {text}
      </p>
      <ButtonLink
        className="mt-2"
        render={<Link hash="download" to="/" />}
        size="lg"
        variant="solid"
      >
        <DotIcon name="download" />
        Download Echo, free
      </ButtonLink>
      {footer && <p className="text-[13px] text-e-fg-3">{footer}</p>}
    </aside>
  );
}
