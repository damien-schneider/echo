import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
} from "bun:test";

class FakeAudio extends EventTarget {
  static created: FakeAudio[] = [];
  currentTime = 0;
  duration = 7;
  ended = false;
  paused = true;
  preload = "";
  src = "";

  constructor() {
    super();
    FakeAudio.created.push(this);
  }

  pause() {
    this.paused = true;
    this.dispatchEvent(new Event("pause"));
  }

  play() {
    this.paused = false;
    this.dispatchEvent(new Event("loadedmetadata"));
    this.dispatchEvent(new Event("play"));
    return Promise.resolve();
  }

  removeAttribute(name: string) {
    if (name === "src") {
      this.src = "";
    }
  }
}

const realGlobals = {
  Audio: globalThis.Audio,
  cancelAnimationFrame: globalThis.cancelAnimationFrame,
  requestAnimationFrame: globalThis.requestAnimationFrame,
};

Object.assign(globalThis, {
  Audio: FakeAudio,
  cancelAnimationFrame: () => undefined,
  requestAnimationFrame: () => 0,
});

const { usePlaybackStore } = await import("@/features/playback/playback-store");
const store = () => usePlaybackStore.getState();
const first = { id: "entry:1", src: "asset://echo-1.wav" };
const second = { id: "meeting:2", src: "asset://meeting-2.wav" };

beforeEach(() => store().stop());
afterEach(() => store().stop());
afterAll(() => Object.assign(globalThis, realGlobals));

describe("playback", () => {
  it("plays a recording and learns its length", async () => {
    await store().toggle(first);

    expect(store()).toMatchObject({
      duration: 7,
      playing: true,
      sourceId: "entry:1",
    });
  });

  it("pauses and resumes the same recording in place", async () => {
    await store().toggle(first);
    store().seek(first, 3.5);
    await store().toggle(first);

    expect(store()).toMatchObject({ playing: false, position: 3.5 });

    await store().toggle(first);
    expect(store()).toMatchObject({
      playing: true,
      position: 3.5,
      sourceId: "entry:1",
    });
  });

  it("starting another recording replaces the first, from its start", async () => {
    await store().toggle(first);
    store().seek(first, 3);
    await store().toggle(second);

    expect(store()).toMatchObject({
      playing: true,
      position: 0,
      sourceId: "meeting:2",
    });
    expect(FakeAudio.created).toHaveLength(1);
    expect(FakeAudio.created[0]?.src).toBe("asset://meeting-2.wav");
  });

  it("keeps the playhead inside the recording", async () => {
    await store().toggle(first);
    store().seek(first, 40);
    expect(store().position).toBe(7);

    store().seek(first, -3);
    expect(store().position).toBe(0);
  });

  it("seeking a recording that is not loaded loads it paused at that point", async () => {
    await store().toggle(first);
    store().seek(second, 12);

    expect(store()).toMatchObject({
      playing: false,
      position: 12,
      sourceId: "meeting:2",
    });
  });

  it("plays from a point of a recording", async () => {
    await store().playFrom(second, 2);

    expect(store()).toMatchObject({
      playing: true,
      position: 2,
      sourceId: "meeting:2",
    });
  });

  it("stopping forgets the recording", async () => {
    await store().toggle(first);
    store().stop();

    expect(store()).toMatchObject({ playing: false, sourceId: null });
  });
});
