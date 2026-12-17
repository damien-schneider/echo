import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { EchoLogo } from "@/components/icons/echo-logo";
import { GithubIcon } from "@/components/icons/github-icon";
import { useGithubData } from "@/hooks/use-github-data";
import { githubRepoUrl } from "@/lib/site-links";

const footerLinkClass =
  "rounded-sm text-[14px] text-fg-3 transition-colors hover:text-fg-1";

function FooterColumn({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <nav aria-label={title} className="flex w-40 flex-col gap-3">
      <h2 className="font-medium text-[13px] text-fg-1">{title}</h2>
      {children}
    </nav>
  );
}

type FooterLinkTarget =
  | { hash: "download" | "models"; label: string }
  | { href: string; label: string }
  | {
      label: string;
      to:
        | "/blog"
        | "/contributing"
        | "/faq"
        | "/license"
        | "/privacy"
        | "/roadmap"
        | "/terms"
        | "/vs";
    };

const footerColumns: readonly {
  links: readonly FooterLinkTarget[];
  title: string;
}[] = [
  {
    links: [
      { hash: "download", label: "Download" },
      { hash: "models", label: "Models" },
      { label: "Compare", to: "/vs" },
      { label: "Roadmap", to: "/roadmap" },
    ],
    title: "Product",
  },
  {
    links: [
      { label: "FAQ", to: "/faq" },
      { label: "Blog", to: "/blog" },
      { label: "Contributing", to: "/contributing" },
      { href: githubRepoUrl, label: "GitHub" },
    ],
    title: "Learn",
  },
  {
    links: [
      { label: "Privacy", to: "/privacy" },
      { label: "Terms", to: "/terms" },
      { label: "License", to: "/license" },
    ],
    title: "Legal",
  },
];

function FooterLink({ link }: { link: FooterLinkTarget }) {
  if ("href" in link) {
    return (
      <a
        className={footerLinkClass}
        href={link.href}
        rel="noopener noreferrer"
        target="_blank"
      >
        {link.label}
      </a>
    );
  }
  if ("hash" in link) {
    return (
      <Link className={footerLinkClass} hash={link.hash} to="/">
        {link.label}
      </Link>
    );
  }
  return (
    <Link className={footerLinkClass} to={link.to}>
      {link.label}
    </Link>
  );
}

function FooterBottom() {
  const { release } = useGithubData();
  return (
    <div className="flex items-center gap-3">
      <p className="flex-1 text-[13px] text-fg-4">
        © {new Date().getFullYear()} Echo · MIT license
      </p>
      {release && (
        <span className="font-mono text-[12px] text-fg-4">
          v{release.version}
        </span>
      )}
      <a
        aria-label="Echo on GitHub"
        className="rounded-sm text-fg-3 transition-colors hover:text-fg-1"
        href={githubRepoUrl}
        rel="noopener noreferrer"
        target="_blank"
      >
        <GithubIcon className="size-4" />
      </a>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[1440px] px-5 pt-24 pb-12 sm:px-10 lg:px-40 lg:pt-40">
      <div className="flex flex-col gap-12 pt-12 pb-16 lg:flex-row lg:gap-16">
        <div className="flex flex-1 flex-col gap-4">
          <EchoLogo className="h-[22px] self-start text-fg-1" />
          <p className="max-w-[300px] text-[14px] text-fg-3 leading-[1.55]">
            Private dictation and meeting transcription for macOS, Windows and
            Linux.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:flex sm:gap-16">
          {footerColumns.map((column) => (
            <FooterColumn key={column.title} title={column.title}>
              {column.links.map((link) => (
                <FooterLink key={link.label} link={link} />
              ))}
            </FooterColumn>
          ))}
        </div>
      </div>
      <FooterBottom />
    </footer>
  );
}
