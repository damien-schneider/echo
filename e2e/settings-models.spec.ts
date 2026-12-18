import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const QWEN_ID = "polish-qwen3-4b-instruct-2507";
const GEMMA_ID = "polish-gemma-4-e2b-it";
const POLISH_CATALOG = [
  { download_size_mb: 2497, id: QWEN_ID, name: "Qwen3 4B" },
  { download_size_mb: 3427, id: GEMMA_ID, name: "Gemma 4 E2B" },
];

const transcriptionProfile = (
  size: string,
  label: string,
  downloadMb: number,
  extra: Record<string, unknown>
) => ({
  description: `${label} transcription.`,
  download_size_mb: downloadMb,
  is_active: false,
  is_downloaded: false,
  is_downloading: false,
  is_recommended: false,
  label,
  memory_mb: 500,
  partial_download_mb: null,
  size,
  ...extra,
});

// Small in use, Medium never fetched, Large paused at 472 MB.
const PROFILES = [
  transcriptionProfile("small", "Small", 190, {
    is_active: true,
    is_downloaded: true,
  }),
  transcriptionProfile("medium", "Medium", 574, {}),
  transcriptionProfile("large", "Large", 1080, { partial_download_mb: 472 }),
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ catalog, profiles, activeId, candidateId }) => {
      const state = window.__ECHO_TEST_STATE__;
      const respond = state.respond;
      const query = new URLSearchParams(window.location.search);
      let legacyFilesMb: number | null = 2340;
      const installed = new Set([activeId]);
      if (query.has("installedCandidate")) {
        installed.add(candidateId);
      }
      const partials = new Map(
        query.has("partialCandidate") ? [[candidateId, 721]] : []
      );
      let deletion: PromiseWithResolvers<void> | undefined;
      const refreshCatalog = () =>
        window.__ECHO_TEST__.emit("polish-models-changed", null);

      state.respond = (command, args) => {
        const answer = respond(command, args);
        const modelId =
          args && typeof args === "object" && "modelId" in args
            ? args.modelId
            : undefined;
        switch (command) {
          case "get_legacy_model_files_mb":
            return legacyFilesMb;
          case "delete_legacy_model_files":
            legacyFilesMb = null;
            return answer;
          case "get_transcription_profiles":
            return profiles;
          case "get_transcription_model_status":
            return "small";
          case "get_polish_models":
            return {
              models: catalog.map((model) => ({
                ...model,
                description: "",
                is_active: model.id === activeId,
                is_downloaded: installed.has(model.id),
                is_downloading: false,
                languages: { kind: "undocumented" },
                memory_mb: null,
                partial_download_mb: partials.get(model.id) ?? null,
                supports_thinking: false,
                supports_voice_commands: model.id === activeId,
              })),
              selecting_model_id: null,
            };
          case "delete_model":
            if (query.has("failDeletion")) {
              deletion = Promise.withResolvers<void>();
              return deletion.promise;
            }
            if (typeof modelId === "string") {
              installed.delete(modelId);
              partials.delete(modelId);
              refreshCatalog();
            }
            return answer;
          case "test:fail-deletion":
            deletion?.reject(args);
            return null;
          default:
            return answer;
        }
      };
    },
    {
      activeId: QWEN_ID,
      candidateId: GEMMA_ID,
      catalog: POLISH_CATALOG,
      profiles: PROFILES,
    }
  );
});

const openStorage = async (page: Page, query = "") => {
  await page.goto(`/?accessibility=granted&polish=ready&${query}`);
  await openSettingsPage(page, "General", "Storage");
  return page.getByRole("list", { name: "Models on disk" });
};

test("Storage lists every model on disk, what it does and its size", async ({
  page,
}) => {
  const models = await openStorage(page);
  const rows = models.getByRole("listitem");
  await expect(rows).toHaveCount(4);
  expect(
    await rows.evaluateAll((items) => items.map((i) => i.ariaLabel))
  ).toEqual(["Qwen3 4B", "Small", "Sortformer", "Large"]);
  const expected = {
    Large: ["Download paused, 608 MB to go.", "472 MB"],
    "Qwen3 4B": ["Clean up in Dictate, Polish and Chat.", "2.5 GB"],
    Small: ["Transcribes your dictations.", "190 MB"],
    Sortformer: ["Tells speakers apart in Meetings.", "470 MB"],
  };
  for (const [name, texts] of Object.entries(expected)) {
    const row = models.getByRole("listitem", { name, exact: true });
    for (const text of texts) {
      await expect(row).toContainText(text);
    }
  }
  // Models that were never downloaded take no space.
  await expect(models.getByRole("listitem", { name: "Medium" })).toHaveCount(0);
  await expect(page.getByText("When Large finishes")).toBeVisible();
});

test("models in use offer no Remove", async ({ page }) => {
  const models = await openStorage(page);
  for (const name of ["Qwen3 4B", "Small", "Sortformer"]) {
    await expect(
      models.getByRole("listitem", { name, exact: true }).getByRole("button")
    ).toHaveCount(0);
  }
});

test("an unused model is removed after a second click", async ({ page }) => {
  const models = await openStorage(page, "installedCandidate");
  const gemma = models.getByRole("listitem", { name: "Gemma 4 E2B" });
  await expect(gemma).toContainText("Not used since you switched to Qwen3 4B.");

  await gemma.getByRole("button", { name: "Remove Gemma 4 E2B" }).click();
  expect(await invokedCommandPayloads(page, "delete_model")).toEqual([]);
  await gemma
    .getByRole("button", { name: "Remove Gemma 4 E2B: click again to confirm" })
    .click();

  await expect
    .poll(() => invokedCommandPayloads(page, "delete_model"))
    .toEqual([`{"modelId":"${GEMMA_ID}"}`]);
  await expect(gemma).toHaveCount(0);
});

test("a failed removal is reported on the model it concerns", async ({
  page,
}) => {
  const models = await openStorage(page, "installedCandidate&failDeletion");
  const gemma = models.getByRole("listitem", { name: "Gemma 4 E2B" });
  await gemma.getByRole("button", { name: "Remove Gemma 4 E2B" }).click();
  await gemma
    .getByRole("button", { name: "Remove Gemma 4 E2B: click again to confirm" })
    .click();
  await page.evaluate(() =>
    window.__ECHO_TEST_STATE__.respond(
      "test:fail-deletion",
      "Wait for the current language model operation to finish."
    )
  );
  await expect(gemma.getByRole("alert")).toHaveText(
    "Couldn’t remove Gemma 4 E2B. Try again."
  );
  // the backend's reason stays readable, muted under our sentence
  await expect(
    gemma.getByText("Wait for the current language model operation to finish.")
  ).toBeVisible();
});

test("a paused transcription download resumes without switching models", async ({
  page,
}) => {
  const models = await openStorage(page);
  await models
    .getByRole("listitem", { name: "Large" })
    .getByRole("button", { name: "Resume Large" })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "download_transcription_profile"))
    .toEqual(['{"size":"large"}']);
  expect(
    await invokedCommandPayloads(page, "select_transcription_model_size")
  ).toEqual([]);
});

test("a paused language model download resumes without switching models", async ({
  page,
}) => {
  const models = await openStorage(page, "partialCandidate");
  const gemma = models.getByRole("listitem", { name: "Gemma 4 E2B" });
  await expect(gemma).toContainText("721 MB");
  await gemma.getByRole("button", { name: "Resume Gemma 4 E2B" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "download_language_model"))
    .toEqual([`{"modelId":"${GEMMA_ID}"}`]);
  expect(await invokedCommandPayloads(page, "select_polish_model")).toEqual([]);
});

test("files from older versions state their size and go once deleted", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted&polish=ready");
  await openSettingsPage(page, "General", "Advanced");
  const remove = page.getByRole("button", {
    name: "Delete files from older versions",
  });
  await expect(page.getByText("2.3 GB", { exact: true })).toBeVisible();

  await remove.click();
  await page
    .getByRole("button", {
      name: "Delete files from older versions: click again to confirm",
    })
    .click();

  await expect
    .poll(() => invokedCommandPayloads(page, "delete_legacy_model_files"))
    .toHaveLength(1);
  await expect(page.getByText("Files from older versions")).toHaveCount(0);
});
