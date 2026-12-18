import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from "bun:test";
import { toast } from "sonner";
import type { HistoryEntry } from "@/features/history/feed/history-schemas";
import { mockExports } from "@/test/mock-exports";

const backend: { failure: unknown; rows: unknown[] } = {
  failure: null,
  rows: [],
};

await mockExports("@tauri-apps/api/core", {
  invoke: () =>
    backend.failure === null
      ? Promise.resolve(backend.rows)
      : Promise.reject(backend.failure),
});

// a static import would load the actions before the Tauri mock exists
const actions = await import("@/features/history/feed/history-actions");

const failingActions: [string, () => Promise<boolean>, string][] = [
  [
    "retranscribe",
    () => actions.retranscribeEntry(1),
    "Couldn’t retranscribe the entry. Try again.",
  ],
  [
    "delete",
    () => actions.deleteHistoryEntry(1),
    "Couldn’t delete the entry. Try again.",
  ],
  [
    "star toggle",
    () => actions.toggleSaved(1),
    "Couldn’t update the star. Try again.",
  ],
  [
    "keyboard input delete",
    () => actions.deleteInputEntry(1),
    "Couldn’t delete the entry. Try again.",
  ],
  [
    "keyboard inputs clear",
    () => actions.clearInputEntries(),
    "Couldn’t clear the typed text. Try again.",
  ],
  [
    "capture delete",
    () => actions.deleteCapture(1),
    "Couldn’t delete the capture. Try again.",
  ],
];

let shownErrors: string[] = [];
let shownDetails: unknown[] = [];

beforeEach(() => {
  backend.failure = null;
  backend.rows = [];
  shownErrors = [];
  shownDetails = [];
  spyOn(toast, "error").mockImplementation((message, options) => {
    shownErrors.push(String(message));
    shownDetails.push(options?.description);
    return 0;
  });
});

afterEach(() => {
  mock.restore();
});

describe("history actions", () => {
  for (const [name, run, message] of failingActions) {
    it(`a failed ${name} says what failed, with the backend's reason as detail`, async () => {
      backend.failure = "Failed to load audio file: echo-1.wav is gone";

      const succeeded = await run();

      expect(succeeded).toBe(false);
      expect(shownErrors).toEqual([message]);
      expect(shownDetails).toEqual([
        "Failed to load audio file: echo-1.wav is gone",
      ]);
    });
  }

  it("a failure the backend does not explain still tells the user what to do", async () => {
    backend.failure = { code: 5 };

    await actions.deleteHistoryEntry(1);

    expect(shownErrors).toEqual(["Couldn’t delete the entry. Try again."]);
    expect(shownDetails).toEqual([undefined]);
  });

  it("an action that works shows no error", async () => {
    const succeeded = await actions.retranscribeEntry(1);

    expect(succeeded).toBe(true);
    expect(shownErrors).toEqual([]);
  });
});

describe("loading the history", () => {
  it("reports a failed load with the backend's reason instead of an empty history", async () => {
    backend.failure = "database is locked";

    expect(await actions.loadHistory()).toEqual({
      detail: "database is locked",
      status: "error",
    });
    expect(await actions.loadInputEntries()).toEqual({
      detail: "database is locked",
      status: "error",
    });
  });

  it("reports data the backend should never send as a failed load", async () => {
    backend.rows = [{ id: "one" }];

    expect(await actions.loadHistory()).toEqual({
      detail: "get_history_entries returned unexpected data",
      status: "error",
    });
  });

  it("gives the entries when the load works", async () => {
    const entry: HistoryEntry = {
      file_name: "echo-1.wav",
      id: 1,
      post_process_prompt: null,
      post_processed_text: null,
      saved: false,
      timestamp: 0,
      title: "Note",
      transcription_text: "hello",
    };
    backend.rows = [entry];

    expect(await actions.loadHistory()).toEqual({
      data: [entry],
      status: "ready",
    });
  });
});
