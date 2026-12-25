import { afterAll, describe, expect, it } from "bun:test";
import { mockExports } from "@/test/mock-exports";

const lengths: Record<string, number> = {
  "asset:///rec/a.wav": 4,
  "asset:///rec/b.wav": 9,
};
const pathCalls: string[] = [];

class FakeAudio extends EventTarget {
  static created = 0;
  static loaded: string[] = [];
  duration = Number.NaN;
  preload = "";

  constructor() {
    super();
    FakeAudio.created += 1;
  }

  set src(value: string) {
    FakeAudio.loaded.push(value);
    const length = lengths[value];
    setTimeout(() => {
      this.duration = length ?? Number.NaN;
      this.dispatchEvent(
        new Event(length === undefined ? "error" : "loadedmetadata")
      );
    }, 1);
  }

  removeAttribute() {
    return undefined;
  }
}

const realAudio = globalThis.Audio;
Object.assign(globalThis, { Audio: FakeAudio });

await mockExports("@tauri-apps/api/core", {
  convertFileSrc: (path: string) => `asset://${path}`,
  invoke: (_command: string, args: { fileName: string }) => {
    pathCalls.push(args.fileName);
    return Promise.resolve(`/rec/${args.fileName}`);
  },
});

const { requestRecordingInfo, useRecordingInfoStore } = await import(
  "@/features/playback/recordings"
);

afterAll(() => Object.assign(globalThis, { Audio: realAudio }));

const settled = (fileNames: string[]) =>
  new Promise<void>((resolve) => {
    const check = () => {
      const { infos } = useRecordingInfoStore.getState();
      if (fileNames.every((name) => name in infos)) {
        resolve();
      } else {
        setTimeout(check, 2);
      }
    };
    check();
  });

describe("recording info", () => {
  it("reads lengths one at a time, in request order, with one audio element", async () => {
    requestRecordingInfo("a.wav");
    requestRecordingInfo("gone.wav");
    requestRecordingInfo("b.wav");
    await settled(["a.wav", "gone.wav", "b.wav"]);

    expect(FakeAudio.loaded).toEqual([
      "asset:///rec/a.wav",
      "asset:///rec/gone.wav",
      "asset:///rec/b.wav",
    ]);
    expect(FakeAudio.created).toBe(1);
    expect(useRecordingInfoStore.getState().infos).toEqual({
      "a.wav": { duration: 4, src: "asset:///rec/a.wav", status: "ready" },
      "b.wav": { duration: 9, src: "asset:///rec/b.wav", status: "ready" },
      "gone.wav": { status: "missing" },
    });
  });

  it("reads each recording once, however often rows ask", async () => {
    requestRecordingInfo("a.wav");
    requestRecordingInfo("a.wav");
    await settled(["a.wav"]);

    expect(pathCalls.filter((name) => name === "a.wav")).toHaveLength(1);
  });
});
