import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  primaryNavLinks,
  secondaryNavLinks,
} from "@/components/site/site-nav-links";
import { GlyphSwap } from "@/components/ui/glyph-swap";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { githubRepoUrl } from "@/lib/site-links";

const navLinks = [...primaryNavLinks, ...secondaryNavLinks];

function MobileLinks({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="Mobile" className="flex flex-col gap-1">
      {navLinks.map((link) => (
        <Link
          className="type-copy-sm flex min-h-11 items-center rounded-full px-4 font-medium text-e-fg-2 transition-[background-color,color] hover:bg-e-fill-1 hover:text-e-fg-1 active:bg-e-fill-2"
          hash={link.hash}
          key={link.hash}
          onClick={onNavigate}
          to="/"
        >
          {link.label}
        </Link>
      ))}
      <div className="mt-2 flex gap-2">
        <ButtonLink
          className="flex-1"
          href={githubRepoUrl}
          onClick={onNavigate}
          rel="noopener noreferrer"
          size="md"
          target="_blank"
          variant="surface"
        >
          GitHub
        </ButtonLink>
        <ButtonLink
          className="flex-1"
          onClick={onNavigate}
          render={<Link hash="download" to="/" />}
          size="md"
          variant="solid"
        >
          Download
        </ButtonLink>
      </div>
    </nav>
  );
}

// Popover gives outside-press, Escape and focus return for free.
export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex items-center gap-1 lg:hidden">
      <ThemeToggle />
      <Popover modal onOpenChange={setIsOpen} open={isOpen}>
        <PopoverTrigger
          render={
            <Button
              aria-expanded={isOpen}
              aria-label="Toggle navigation"
              iconOnly
              size="md"
              variant="ghost"
            />
          }
        >
          <GlyphSwap
            current={isOpen ? "close" : "menu"}
            glyphs={["menu", "close"]}
          />
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="w-[calc(100vw-24px)] max-w-[360px]"
          id="echo-navigation"
          padding="sm"
          sideOffset={8}
        >
          <MobileLinks onNavigate={() => setIsOpen(false)} />
          {/* A modal popover traps focus only when it holds a close control. */}
          <PopoverClose className="sr-only">Close navigation</PopoverClose>
        </PopoverContent>
      </Popover>
    </div>
  );
}
