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

beforeEach(() => store().stop());
afterEach(() => store().stop());
afterAll(() => Object.assign(globalThis, realGlobals));

describe("recording playback", () => {
  it("plays a recording and learns its length", async () => {
    await store().toggle(1, "asset://echo-1.wav");

    expect(store()).toMatchObject({ duration: 7, entryId: 1, playing: true });
  });

  it("pauses and resumes the same recording in place", async () => {
    await store().toggle(1, "asset://echo-1.wav");
    store().seek(3.5);
    await store().toggle(1, "asset://echo-1.wav");

    expect(store()).toMatchObject({ playing: false, position: 3.5 });

    await store().toggle(1, "asset://echo-1.wav");
    expect(store()).toMatchObject({ entryId: 1, playing: true, position: 3.5 });
  });

  it("starting another recording replaces the first, from its start", async () => {
    await store().toggle(1, "asset://echo-1.wav");
    store().seek(3.5);
    await store().toggle(2, "asset://echo-2.wav");

    expect(store()).toMatchObject({ entryId: 2, playing: true, position: 0 });
    expect(FakeAudio.created).toHaveLength(1);
    expect(FakeAudio.created[0]?.src).toBe("asset://echo-2.wav");
  });

  it("keeps the playhead inside the recording", async () => {
    await store().toggle(1, "asset://echo-1.wav");
    store().seek(40);

    expect(store().position).toBe(7);
  });

  it("loading a recording shows it without playing, and keeps the place of the one already there", async () => {
    store().load(1, "asset://echo-1.wav");
    expect(store()).toMatchObject({ entryId: 1, playing: false });

    await store().toggle(1, "asset://echo-1.wav");
    store().seek(3);
    store().load(1, "asset://echo-1.wav");
    expect(store()).toMatchObject({ playing: true, position: 3 });
  });

  it("stopping forgets the recording", async () => {
    await store().toggle(1, "asset://echo-1.wav");
    store().stop();

    expect(store()).toMatchObject({ entryId: null, playing: false });
  });
});
