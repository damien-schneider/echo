import { describe, expect, it } from "bun:test";
import { z } from "zod";
import {
  dataOr,
  LOADING,
  loaded,
  loadFailed,
  parseInvoked,
  settle,
} from "@/lib/async/load-state";

describe("load state", () => {
  it("carries the data once ready", () => {
    expect(loaded([1, 2])).toEqual({ data: [1, 2], status: "ready" });
    expect(dataOr(loaded("path"), null)).toBe("path");
    expect(dataOr(LOADING, null)).toBeNull();
  });

  it("keeps the backend reason as a detail, never as the message", () => {
    expect(loadFailed("disk read failed")).toEqual({
      detail: "disk read failed",
      status: "error",
    });
    expect(loadFailed({ code: 3 })).toEqual({ status: "error" });
    expect(dataOr(loadFailed("gone"), [])).toEqual([]);
  });

  it("turns a read into a load that never throws", async () => {
    expect(await settle(() => Promise.resolve(7))).toEqual(loaded(7));
    expect(await settle(() => Promise.reject("database is locked"))).toEqual(
      loadFailed("database is locked")
    );
  });

  it("names the command when its payload has the wrong shape", () => {
    expect(parseInvoked("list_prompts", z.string(), "ok")).toBe("ok");
    expect(() => parseInvoked("list_prompts", z.string(), 4)).toThrow(
      "list_prompts returned unexpected data"
    );
  });
});
