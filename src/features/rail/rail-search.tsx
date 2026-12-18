import { cn } from "@ctrl-ui/react/lib/cn";
import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { DotIcon } from "@echo/ui/dot-icon";
import { useEffect, useRef } from "react";
import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";

const platform = getNormalizedOsPlatform();
const FIND_SHORTCUT = shortcutName(
  platform === "mac" ? "cmd+f" : "ctrl+f",
  platform
);

interface RailSearchProps {
  onChange: (query: string) => void;
  onSubmit: () => void;
  query: string;
}

/** ⌘F (Ctrl F) focuses it from anywhere in the window. */
// ⌘F / Ctrl+F jumps to the search field from anywhere in the window.
const useFocusOnFind = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focusOnFind = (event: KeyboardEvent) => {
      const isFind =
        event.key.toLowerCase() === "f" &&
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey;
      if (isFind) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener("keydown", focusOnFind);
    return () => document.removeEventListener("keydown", focusOnFind);
  }, []);
  return inputRef;
};

export function RailSearch({ query, onChange, onSubmit }: RailSearchProps) {
  const inputRef = useFocusOnFind();
  return (
    <InputGroup className="h-8 w-full" size="sm">
      <InputGroupAddon>
        <DotIcon className="text-e-fg-3" name="search" size={14} />
      </InputGroupAddon>
      <Input
        aria-label="Search settings"
        className="ml-[7px]"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            onSubmit();
          }
          if (event.key === "Escape") {
            onChange("");
          }
        }}
        placeholder="Search"
        ref={inputRef}
        type="search"
        value={query}
      />
      {/* 24px key 4px inside the 32px pill on every side: concentric with its end cap */}
      <InputGroupAddon aria-hidden="true" className="-mr-[7px]">
        <span
          className={cn(
            "type-hint flex h-6 items-center rounded-full px-2 font-medium text-e-fg-3 transition-opacity duration-(--e-dur-1) ease-(--e-ease-out)",
            query !== "" && "opacity-0"
          )}
        >
          {FIND_SHORTCUT}
        </span>
      </InputGroupAddon>
    </InputGroup>
  );
}
