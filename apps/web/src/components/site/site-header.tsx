import { Link } from "@tanstack/react-router";
import { EchoLogo } from "@/components/icons/echo-logo";
import { GithubIcon } from "@/components/icons/github-icon";
import { MobileNav } from "@/components/site/mobile-nav";
import {
  primaryNavLinks,
  secondaryNavLinks,
} from "@/components/site/site-nav-links";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useGithubData } from "@/hooks/use-github-data";
import { githubRepoUrl } from "@/lib/site-links";

const navLinkClass =
  "rounded-full font-medium text-[14px] text-fg-2 transition-colors hover:text-fg-1";

function GithubButton() {
  const { stars } = useGithubData();
  return (
    <LumenButtonLink
      aria-label={stars ? `GitHub, ${stars} stars` : "GitHub"}
      href={githubRepoUrl}
      rel="noopener noreferrer"
      target="_blank"
      tone="ghost"
    >
      <GithubIcon className="size-4" />
      GitHub
      {stars !== null && (
        <span className="font-medium font-mono text-[11px] text-fg-3">
          {stars}
        </span>
      )}
    </LumenButtonLink>
  );
}

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-40 flex h-[52px] items-center justify-between px-5 sm:px-10">
      <nav aria-label="Main" className="flex items-center gap-11">
        <Link aria-label="Echo home" className="rounded-sm text-fg-1" to="/">
          <EchoLogo />
        </Link>
        <ul className="hidden items-center gap-[26px] lg:flex">
          {primaryNavLinks.map((link) => (
            <li key={link.hash}>
              <Link className={navLinkClass} hash={link.hash} to="/">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden items-center gap-[26px] lg:flex">
        <ul className="flex items-center gap-[26px]">
          {secondaryNavLinks.map((link) => (
            <li key={link.hash}>
              <Link className={navLinkClass} hash={link.hash} to="/">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <GithubButton />
          <LumenButtonLink
            render={<Link hash="download" to="/" />}
            tone="primary"
          >
            Download
          </LumenButtonLink>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
