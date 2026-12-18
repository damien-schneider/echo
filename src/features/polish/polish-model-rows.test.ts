import { describe, expect, test } from "bun:test";
import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import {
  polishCatalogRows,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import type { PolishStatus } from "@/lib/types";

const model = (
  overrides: Partial<PolishCatalogModel> = {}
): PolishCatalogModel => ({
  description: "Balanced everyday language model.",
  download_size_mb: 2497,
  id: "qwen",
  is_active: false,
  is_downloaded: false,
  is_downloading: false,
  languages: { kind: "undocumented" },
  memory_mb: 3127,
  name: "Qwen3 4B",
  partial_download_mb: null,
  supports_thinking: false,
  supports_voice_commands: true,
  ...overrides,
});

const ready: PolishStatus = { message: "ready", state: "ready" };

const row = (
  overrides: Partial<Parameters<typeof polishModelRowState>[0]> = {}
) =>
  polishModelRowState({
    isBusy: false,
    isDeleting: false,
    isRepairing: false,
    isSelecting: false,
    model: model(),
    ...overrides,
  });

describe("one language model row", () => {
  test("the active downloaded model is in use and offers no action", () => {
    const state = row({
      activeStatus: ready,
      model: model({ is_active: true, is_downloaded: true }),
    });
    expect(state.isInUse).toBe(true);
    expect(state.status).toBeUndefined();
    expect(state.action).toEqual({ kind: "none" });
  });

  test("a downloaded model can be used", () => {
    const state = row({ model: model({ is_downloaded: true }) });
    expect(state.action).toMatchObject({ kind: "model", label: "Use" });
  });

  test("an interrupted download says how far it got and resumes", () => {
    const state = row({ model: model({ partial_download_mb: 721 }) });
    expect(state.status).toEqual({
      message: "Download paused.",
      tone: "muted",
    });
    // The spec carries the amount; a paused row has no progress line.
    expect(state.progress).toBeUndefined();
    expect(state.transferSpec).toBe("0.7 / 2.5 GB");
    expect(state.action).toMatchObject({ kind: "model", label: "Resume" });
  });

  test("a download in flight shows its progress", () => {
    const state = row({
      isSelecting: true,
      transfer: { percentage: 30, phase: "downloading" },
    });
    expect(state.progress).toEqual({ percentage: 30 });
    expect(state.transferSpec).toBe("0.7 / 2.5 GB");
    // The head says it downloads, so the option keeps its description.
    expect(state.status).toBeUndefined();
    expect(state.isDownloading).toBe(true);
  });

  test("a download asked for shows a line before the first progress", () => {
    const state = row({ isSelecting: true });
    expect(state.status).toEqual({ message: "Preparing…", tone: "muted" });
    expect(state.progress).toEqual({ percentage: null });
  });

  test("verification shows a line without an amount", () => {
    const state = row({
      isSelecting: true,
      transfer: { phase: "verifying" },
    });
    expect(state.progress).toEqual({ percentage: null });
    expect(state.transferSpec).toBeUndefined();
  });

  test("verification replaces the progress with a message", () => {
    const state = row({
      isSelecting: true,
      transfer: { phase: "verifying" },
    });
    expect(state.status).toEqual({
      message: "Verifying model files…",
      tone: "muted",
    });
    expect(state.action).toEqual({ kind: "none" });
  });

  test("an active model that needs repair offers Repair", () => {
    const state = row({
      activeStatus: { message: "Broken runtime", state: "repair" },
      model: model({ is_active: true, is_downloaded: true }),
    });
    expect(state.status).toEqual({ message: "Broken runtime", tone: "error" });
    expect(state.action).toEqual({ kind: "repair" });
  });

  test("a failed command is shown as an error and can be retried", () => {
    const state = row({
      error: "Download failed.",
      model: model({ partial_download_mb: 100 }),
    });
    expect(state.status).toEqual({
      message: "Download failed.",
      tone: "error",
    });
    expect(state.action).toMatchObject({ kind: "model", label: "Resume" });
  });
});

describe("the language model catalog", () => {
  const catalog = {
    models: [
      model({ id: "qwen", is_active: true, is_downloaded: true }),
      model({ id: "gemma", name: "Gemma 4 E2B" }),
    ],
    selecting_model_id: null,
  };

  test("only the active model follows the runtime status", () => {
    const rows = polishCatalogRows({
      catalog,
      status: { ...ready, model: undefined },
      transfers: new Map(),
    });
    expect(rows.map((entry) => entry.activeStatus)).toEqual([
      { ...ready, model: undefined },
      undefined,
    ]);
    expect(rows.every((entry) => !entry.isBusy)).toBe(true);
  });

  test("selecting a model marks it and keeps the others busy", () => {
    const rows = polishCatalogRows({
      action: { command: "select_polish_model", modelId: "gemma" },
      catalog,
      status: ready,
      transfers: new Map(),
    });
    expect(rows.map((entry) => entry.isSelecting)).toEqual([false, true]);
    expect(rows.every((entry) => entry.isBusy)).toBe(true);
    expect(rows[0]?.activeStatus).toBeUndefined();
  });

  test("an action error belongs to the model it ran on", () => {
    const rows = polishCatalogRows({
      actionError: { message: "Nope", modelId: "gemma" },
      catalog,
      status: ready,
      transfers: new Map(),
    });
    expect(rows.map((entry) => entry.error)).toEqual([undefined, "Nope"]);
  });
});
