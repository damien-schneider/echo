import { describe, expect, it } from "bun:test";
import { mergePresence, settlePresence } from "@/features/controls/presence";

const keyOf = (item: string) => item;
const initial = (items: string[]) =>
  items.map((item) => ({ item, key: item, phase: "initial" as const }));
const phases = (entries: { key: string; phase: string }[]) =>
  entries.map(({ key, phase }) => `${key}:${phase}`);

describe("list presence", () => {
  it("marks items that arrive after the first render as added", () => {
    const next = mergePresence(initial(["a", "b"]), ["a", "b", "c"], keyOf);
    expect(phases(next)).toEqual(["a:initial", "b:initial", "c:added"]);
  });

  it("keeps a removed item where it was while it leaves", () => {
    const next = mergePresence(initial(["a", "b", "c"]), ["a", "c"], keyOf);
    expect(phases(next)).toEqual(["a:initial", "b:exiting", "c:initial"]);
  });

  it("keeps a removed first item first", () => {
    const next = mergePresence(initial(["a", "b"]), ["b"], keyOf);
    expect(phases(next)).toEqual(["a:exiting", "b:initial"]);
  });

  it("brings a leaving item back as added", () => {
    const leaving = mergePresence(initial(["a", "b"]), ["a"], keyOf);
    const back = mergePresence(leaving, ["a", "b"], keyOf);
    expect(phases(back)).toEqual(["a:initial", "b:added"]);
  });

  it("uses the newest version of an item that stays", () => {
    const next = mergePresence(
      [{ item: { id: "a", text: "old" }, key: "a", phase: "initial" }],
      [{ id: "a", text: "new" }],
      (item) => item.id
    );
    expect(next[0]?.item.text).toBe("new");
  });

  it("drops items once they have left", () => {
    const leaving = mergePresence(initial(["a", "b"]), ["b"], keyOf);
    expect(phases(settlePresence(leaving))).toEqual(["b:initial"]);
  });
});
