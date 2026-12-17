import { useSyncExternalStore } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButton } from "@/components/ui/lumen-button";
import { isDarkTheme, setDarkTheme, subscribeToTheme } from "@/lib/theme";

const darkOnServer = () => true;

export function ThemeToggle() {
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    isDarkTheme,
    darkOnServer
  );
  return (
    <LumenButton
      aria-label="Toggle color theme"
      aria-pressed={isDark}
      iconOnly
      onClick={() => setDarkTheme(!isDark)}
      tone="ghost"
    >
      <DotIcon className="size-4" glyph={isDark ? "sun" : "moon"} />
    </LumenButton>
  );
}
