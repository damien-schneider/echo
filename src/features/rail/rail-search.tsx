import { Input } from "@ctrl-ui/react/ui/input";
import { InputGroup, InputGroupAddon } from "@ctrl-ui/react/ui/input-group";
import { useEffect, useRef } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { usesNativeTrafficLights } from "@/components/ui/window-controls";

const SHORTCUT_HINT = usesNativeTrafficLights ? "⌘F" : "Ctrl F";

interface RailSearchProps {
  onChange: (query: string) => void;
  onSubmit: () => void;
  query: string;
}

/** Search pill above the rail; ⌘F (Ctrl F) focuses it from anywhere in the window. */
export function RailSearch({ query, onChange, onSubmit }: RailSearchProps) {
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

  return (
    <InputGroup className="h-8 w-full" size="sm">
      <InputGroupAddon>
        <DotIcon className="text-e-fg-3" name="search" size={14} />
      </InputGroupAddon>
      <Input
        aria-label="Search settings"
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
      {query === "" ? (
        <InputGroupAddon aria-hidden="true">
          <span className="text-[11px] text-e-fg-3">{SHORTCUT_HINT}</span>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}
