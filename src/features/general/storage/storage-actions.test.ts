import { beforeEach, describe, expect, it } from "bun:test";
import type { StorageActors } from "@/features/general/storage/storage-actions";
import { mockExports } from "@/test/mock-exports";

let calls: string[] = [];

await mockExports("@tauri-apps/api/core", {
  invoke: (command: string, args: unknown) => {
    calls.push(`${command} ${JSON.stringify(args)}`);
    return Promise.resolve(null);
  },
});

// a static import would load invoke before the Tauri mock exists
const { runStorageAction } = await import(
  "@/features/general/storage/storage-actions"
);

const record =
  (call: string) =>
  (...args: unknown[]) => {
    calls.push([call, ...args].join(" "));
    return Promise.resolve();
  };

const actors: StorageActors = {
  deleteProfile: record("deleteProfile"),
  loadProfiles: record("loadProfiles"),
  meetingModel: (id) => ({
    download: record(`download ${id}`),
    remove: record(`remove ${id}`),
  }),
  removeLanguageModel: record("removeLanguageModel"),
};

beforeEach(() => {
  calls = [];
});

describe("storage actions", () => {
  it("downloads a transcription model, then reads the profiles again", async () => {
    await runStorageAction(
      actors,
      { id: "large", kind: "transcription" },
      "resume"
    );
    expect(calls).toEqual([
      'download_transcription_profile {"size":"large"}',
      "loadProfiles",
    ]);
  });

  it("removes a transcription model by its size", async () => {
    await runStorageAction(
      actors,
      { id: "small", kind: "transcription" },
      "remove"
    );
    expect(calls).toEqual(["deleteProfile small"]);
  });

  it("fetches a language model without making it the one in use", async () => {
    await runStorageAction(actors, { id: "qwen", kind: "polish" }, "download");
    await runStorageAction(actors, { id: "qwen", kind: "polish" }, "remove");
    expect(calls).toEqual([
      'download_language_model {"modelId":"qwen"}',
      "removeLanguageModel qwen",
    ]);
  });

  it("hands meeting models to their own downloader", async () => {
    await runStorageAction(
      actors,
      { id: "diarization-sortformer", kind: "meeting" },
      "resume"
    );
    await runStorageAction(
      actors,
      { id: "meeting-voxtral-realtime", kind: "meeting" },
      "remove"
    );
    expect(calls).toEqual([
      "download diarization-sortformer",
      "remove meeting-voxtral-realtime",
    ]);
  });

  it("refuses a transcription id that isn't a model size", () => {
    expect(() =>
      runStorageAction(actors, { id: "huge", kind: "transcription" }, "remove")
    ).toThrow();
  });
});
