import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  primaryNavLinks,
  secondaryNavLinks,
} from "@/components/site/site-nav-links";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButton, LumenButtonLink } from "@/components/ui/lumen-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { githubRepoUrl } from "@/lib/site-links";

const navLinks = [...primaryNavLinks, ...secondaryNavLinks];

// Escape closes the panel from anywhere and hands focus back to the toggle.
function useEscapeKey(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active, onEscape]);
}

function MobilePanel({ onClose }: { onClose: () => void }) {
  return (
    <nav
      aria-label="Mobile"
      className="absolute inset-x-3 top-[56px] flex flex-col gap-1 rounded-[24px] bg-surface-hi p-3 shadow-window"
      id="echo-navigation"
    >
      {navLinks.map((link) => (
        <Link
          className="rounded-full px-4 py-2.5 font-medium text-[15px] text-fg-2 hover:bg-fill-2 hover:text-fg-1"
          hash={link.hash}
          key={link.hash}
          onClick={onClose}
          to="/"
        >
          {link.label}
        </Link>
      ))}
      <div className="mt-2 flex gap-2">
        <LumenButtonLink
          className="flex-1"
          href={githubRepoUrl}
          onClick={onClose}
          rel="noopener noreferrer"
          target="_blank"
        >
          GitHub
        </LumenButtonLink>
        <LumenButtonLink
          className="flex-1"
          onClick={onClose}
          render={<Link hash="download" to="/" />}
          tone="primary"
        >
          Download
        </LumenButtonLink>
      </div>
    </nav>
  );
}

export function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  useEscapeKey(isOpen, () => {
    setIsOpen(false);
    toggleRef.current?.focus();
  });
  return (
    <div className="flex items-center gap-1 lg:hidden">
      <ThemeToggle />
      <LumenButton
        aria-controls="echo-navigation"
        aria-expanded={isOpen}
        aria-label="Toggle navigation"
        iconOnly
        onClick={() => setIsOpen(!isOpen)}
        ref={toggleRef}
        tone="ghost"
      >
        <DotIcon glyph={isOpen ? "close" : "menu"} />
      </LumenButton>
      {isOpen && <MobilePanel onClose={() => setIsOpen(false)} />}
    </div>
  );
}
