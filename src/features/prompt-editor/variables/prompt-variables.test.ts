import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  PROMPT_VARIABLES,
  unknownVariableNote,
} from "@/features/prompt-editor/variables/prompt-variables";

const RUST_VARIABLE = /const \w+_VARIABLE: &str = "(\w+)";/g;

describe("prompt variables", () => {
  it("offers exactly the variables the backend fills in", () => {
    const rust = readFileSync(
      join(
        import.meta.dir,
        "../../../../src-tauri/src/features/polish/transform/variables.rs"
      ),
      "utf8"
    );
    const filled = [...rust.matchAll(RUST_VARIABLE)].map(
      (match) => match[1] ?? ""
    );
    const offered = PROMPT_VARIABLES.map(({ name }): string => name);
    expect(offered.toSorted()).toEqual(filled.toSorted());
  });

  it("names the variable it does not know, once, and the ones it does", () => {
    expect(
      unknownVariableNote("Be {{ tone }}, really {{tone}}, in {{App}}.")
    ).toBe(
      "Echo doesn’t know {{tone}}. It fills in {{app}}, {{date}} and {{clipboard}}."
    );
    expect(unknownVariableNote("{{tone}} for {{who}}")).toStartWith(
      "Echo doesn’t know {{tone}} or {{who}}."
    );
  });

  it("says nothing about known variables, other braces, or one being typed", () => {
    expect(unknownVariableNote("{{app}} {{ DATE }} {x} {{}} {{to")).toBeNull();
  });
});
