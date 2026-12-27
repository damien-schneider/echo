import { cn } from "@ctrl-ui/react/lib/cn";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { EchoLogo } from "@/components/icons/echo-logo";
import { GithubIcon } from "@/components/icons/github-icon";
import { textLinkRecipe } from "@/components/ui/interactive";
import { siteColumnClass } from "@/components/ui/section-heading";
import { useGithubData } from "@/hooks/use-github-data";
import { githubRepoUrl } from "@/lib/site-links";

const footerLinkClass = cn(
  textLinkRecipe,
  "type-body-sm pointer-coarse:inline-flex pointer-coarse:min-h-11 pointer-coarse:items-center text-e-fg-3"
);

function FooterColumn({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <nav aria-label={title} className="flex w-40 flex-col gap-3">
      <h2 className="type-label font-medium text-e-fg-1">{title}</h2>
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
        | "/legal"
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
      { label: "Legal notice", to: "/legal" },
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
      <p className="type-label flex-1 text-e-fg-3">
        © {new Date().getFullYear()} Echo · MIT license
      </p>
      <span
        aria-hidden={release === null}
        className={cn(
          "type-mono text-e-fg-3 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
          release === null && "opacity-0"
        )}
      >
        {release ? `v${release.version}` : ""}
      </span>
      <a
        aria-label="Echo on GitHub"
        className={cn(
          textLinkRecipe,
          "pointer-coarse:flex pointer-coarse:size-11 pointer-coarse:items-center pointer-coarse:justify-center text-e-fg-3"
        )}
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
    <footer className={cn(siteColumnClass, "pt-24 pb-12 lg:pt-40")}>
      <div className="flex flex-col gap-12 pt-12 pb-16 lg:flex-row lg:gap-16">
        <div className="flex flex-1 flex-col gap-4">
          <EchoLogo className="h-[22px] self-start text-e-fg-1" />
          <p className="type-body-sm max-w-[300px] text-e-fg-3 leading-[1.55]">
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
