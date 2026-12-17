import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AppleIcon } from "@/components/icons/apple-icon";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { cn } from "@/lib/cn";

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
        "flex flex-col items-center gap-4 rounded-[32px] bg-surface px-6 py-12 text-center shadow-card sm:px-10",
        className
      )}
    >
      <h2 className="font-dot font-extrabold text-[28px] text-fg-1 leading-[1.2] sm:text-[32px]">
        {title}
      </h2>
      <p className="max-w-[440px] text-[15px] text-fg-2 leading-[1.6]">
        {text}
      </p>
      <LumenButtonLink
        className="mt-2"
        render={<Link hash="download" to="/" />}
        size="lg"
        tone="primary"
      >
        <AppleIcon className="size-[18px]" />
        Download Echo — it’s free
      </LumenButtonLink>
      {footer && <p className="text-[13px] text-fg-3">{footer}</p>}
    </aside>
  );
}
