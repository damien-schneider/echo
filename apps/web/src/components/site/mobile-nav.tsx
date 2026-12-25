import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, ButtonLink } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import { DotIcon } from "@echo/ui/dot-icon";
import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  primaryNavLinks,
  secondaryNavLinks,
} from "@/components/site/site-nav-links";
import { GlyphSwap } from "@/components/ui/swap";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { githubRepoUrl } from "@/lib/site-links";

const navLinks = [...primaryNavLinks, ...secondaryNavLinks];

// 44 px pills 8 px inside a 30 px panel corner: 22 + 8 = 30, so every corner is concentric.
const pillClass = "[--cui-button-height:44px]";

function MobileLinks({
  onNavigate,
}: {
  onNavigate: (hash: string | null) => void;
}) {
  return (
    <nav aria-label="Mobile" className="flex flex-col gap-1 p-2">
      {navLinks.map((link) => (
        <Link
          className="type-copy-sm flex min-h-11 items-center rounded-full px-4 font-medium text-e-fg-2 transition-[background-color,color,scale] hover:bg-e-fill-1 hover:text-e-fg-1 active:scale-[0.99] active:bg-e-fill-2"
          hash={link.hash}
          key={link.hash}
          onClick={() => onNavigate(link.hash)}
          to="/"
        >
          {link.label}
        </Link>
      ))}
      <div className="mt-2 flex gap-2">
        <ButtonLink
          className={cn("flex-1", pillClass)}
          href={githubRepoUrl}
          onClick={() => onNavigate(null)}
          rel="noopener noreferrer"
          size="md"
          target="_blank"
          variant="surface"
        >
          GitHub
        </ButtonLink>
        <ButtonLink
          className={cn("flex-1", pillClass)}
          onClick={() => onNavigate("download")}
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

// Focus stays in a modal popover only if it holds a close control; this one shows itself only to the keyboard.
function KeyboardClose() {
  return (
    <span className="absolute top-2 right-2 opacity-0 transition-opacity has-[:focus-visible]:opacity-100">
      <PopoverClose
        render={
          <Button
            aria-label="Close navigation"
            className={pillClass}
            iconOnly
            size="md"
            variant="ghost"
          />
        }
      >
        <DotIcon name="close" />
      </PopoverClose>
    </span>
  );
}

// After an in-page link, focus moves on to that section instead of back to the menu button.
function useMenuState() {
  const [isOpen, setIsOpen] = useState(false);
  const destination = useRef<string | null>(null);
  return {
    isOpen,
    navigate: (hash: string | null) => {
      destination.current = hash;
      setIsOpen(false);
    },
    onOpenChange: (open: boolean) => {
      if (open) {
        destination.current = null;
      }
      setIsOpen(open);
    },
    onOpenChangeComplete: (open: boolean) => {
      if (!open && destination.current) {
        document
          .getElementById(destination.current)
          ?.focus({ preventScroll: true });
      }
    },
    returnsFocus: () => destination.current === null,
  };
}

// Popover gives outside-press, Escape and focus return for free.
export function MobileNav() {
  const menu = useMenuState();
  return (
    <div className="flex items-center gap-1 lg:hidden">
      <ThemeToggle />
      <Popover
        modal
        onOpenChange={menu.onOpenChange}
        onOpenChangeComplete={menu.onOpenChangeComplete}
        open={menu.isOpen}
      >
        <PopoverTrigger
          render={
            <Button
              aria-expanded={menu.isOpen}
              aria-label="Toggle navigation"
              iconOnly
              size="md"
              variant="ghost"
            />
          }
        >
          <GlyphSwap
            current={menu.isOpen ? "close" : "menu"}
            glyphs={["menu", "close"]}
          />
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="relative w-[calc(100vw-24px)] max-w-[360px] [--cui-popup-radius:30px]"
          finalFocus={menu.returnsFocus}
          id="echo-navigation"
          padding="none"
          sideOffset={8}
        >
          <MobileLinks onNavigate={menu.navigate} />
          <KeyboardClose />
        </PopoverContent>
      </Popover>
    </div>
  );
}
