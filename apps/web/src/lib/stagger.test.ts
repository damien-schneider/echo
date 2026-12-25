import { describe, expect, test } from "bun:test";
import { splitWords, staggerDelay } from "@/lib/stagger";

describe("staggerDelay", () => {
  test("a short list steps 60 ms apart", () => {
    expect(staggerDelay(0)).toBe("delay-0");
    expect(staggerDelay(3)).toBe("delay-[180ms]");
    expect(staggerDelay(11)).toBe("delay-[660ms]");
  });

  test("a long sentence spreads over the window instead of bunching at the end", () => {
    const count = 17;
    const delays = Array.from({ length: count }, (_, position) =>
      staggerDelay(position, count)
    );
    expect(new Set(delays).size).toBe(count);
    expect(delays.at(-1)).toBe("delay-[660ms]");
  });

  test("items past the window share the last delay", () => {
    expect(staggerDelay(40)).toBe("delay-[660ms]");
  });
});

describe("splitWords", () => {
  test("repeated words keep distinct ids", () => {
    const ids = splitWords("to be or not to be").map((word) => word.id);
    expect(new Set(ids).size).toBe(6);
  });
});
