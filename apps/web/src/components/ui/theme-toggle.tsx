import { Button } from "@ctrl-ui/react/ui/button";
import { useSyncExternalStore } from "react";
import { GlyphSwap } from "@/components/ui/glyph-swap";
import { isDarkTheme, subscribeToTheme, switchTheme } from "@/lib/theme";

const darkOnServer = () => true;

export function ThemeToggle() {
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    isDarkTheme,
    darkOnServer
  );
  return (
    <Button
      aria-label="Toggle color theme"
      aria-pressed={isDark}
      iconOnly
      onClick={() => switchTheme(!isDark)}
      size="md"
      variant="ghost"
    >
      <GlyphSwap current={isDark ? "sun" : "moon"} glyphs={["sun", "moon"]} />
    </Button>
  );
}
