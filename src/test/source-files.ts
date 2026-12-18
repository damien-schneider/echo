import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SRC = join(import.meta.dir, "..");
const SOURCE_FILE = /\.tsx?$/;
const TEST_FILE = /\.test\.tsx?$/;

export interface SourceLine {
  file: string;
  line: number;
  text: string;
}

/** Every line of the app's non-test .ts/.tsx sources, for style guards. */
export const sourceLines = (): SourceLine[] =>
  readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter(
      (file) =>
        SOURCE_FILE.test(file) &&
        !TEST_FILE.test(file) &&
        !file.startsWith("test/")
    )
    .flatMap((file) =>
      readFileSync(join(SRC, file), "utf8")
        .split("\n")
        .map((text, index) => ({ file, line: index + 1, text }))
    );

export const describeLine = ({ file, line, text }: SourceLine) =>
  `${file}:${line} ${text.trim()}`;
