import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Link } from "@tanstack/react-router";
import { EchoLogo } from "@/components/icons/echo-logo";
import { GithubIcon } from "@/components/icons/github-icon";
import { MobileNav } from "@/components/site/mobile-nav";
import {
  primaryNavLinks,
  secondaryNavLinks,
} from "@/components/site/site-nav-links";
import { StarCount } from "@/components/site/star-count";
import { textLinkRecipe } from "@/components/ui/interactive";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { githubRepoUrl } from "@/lib/site-links";

const navLinkClass = cn(textLinkRecipe, "type-body-sm font-medium text-e-fg-2");

function GithubButton() {
  return (
    <ButtonLink
      href={githubRepoUrl}
      rel="noopener noreferrer"
      size="md"
      target="_blank"
      variant="ghost"
    >
      <GithubIcon className="size-(--cui-button-icon)" />
      GitHub
      <StarCount className="type-time" />
    </ButtonLink>
  );
}

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-40 flex h-[52px] items-center justify-between px-5 sm:px-10">
      <nav aria-label="Main" className="flex items-center gap-11">
        <Link
          aria-label="Echo home"
          className={cn(
            textLinkRecipe,
            "pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center text-e-fg-1"
          )}
          to="/"
        >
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
          <ButtonLink
            render={<Link hash="download" to="/" />}
            size="md"
            variant="solid"
          >
            Download
          </ButtonLink>
        </div>
      </div>
      <MobileNav />
    </header>
  );
}
