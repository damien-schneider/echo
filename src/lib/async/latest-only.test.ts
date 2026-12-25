import { describe, expect, it } from "bun:test";
import { latestOnly } from "@/lib/async/latest-only";

const deferred = <T>() => {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((settle, fail) => {
    resolve = settle;
    reject = fail;
  });
  return { promise, reject, resolve };
};

describe("latest only", () => {
  it("drops a slow older answer that lands after a newer one", async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const answers = [slow, fast];
    const read = latestOnly(() => answers.shift()?.promise ?? slow.promise);

    const first = read();
    const second = read();
    fast.resolve("new");
    slow.resolve("old");

    expect(await second).toEqual({ current: true, value: "new" });
    expect(await first).toEqual({ current: false });
  });

  it("passes the newest call's answer and arguments through", async () => {
    const read = latestOnly((id: number) => Promise.resolve(id * 2));

    expect(await read(21)).toEqual({ current: true, value: 42 });
  });

  it("throws only when the newest call fails", async () => {
    const stale = deferred<string>();
    const newest = deferred<string>();
    const answers = [stale, newest];
    const read = latestOnly(() => answers.shift()?.promise ?? stale.promise);

    const first = read();
    const second = read();
    stale.reject(new Error("old failure"));
    newest.reject(new Error("new failure"));

    expect(await first).toEqual({ current: false });
    await expect(second).rejects.toThrow("new failure");
  });
});
