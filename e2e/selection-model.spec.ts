import { emitTauriEvent, invokedCommandPayloads, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect } from "@playwright/test";

const QWEN_ID = "polish-qwen3-4b-instruct-2507";
const GEMMA_ID = "polish-gemma-4-e2b-it";
const MINICPM_ID = "polish-minicpm5-2b";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(
    ({ gemmaId, minicpmId, qwenId }) => {
      const state = window.__ECHO_TEST_STATE__;
      const query = new URLSearchParams(window.location.search);
      const activeId = query.get("active") ?? qwenId;
      const pendingId = query.has("pending") ? gemmaId : null;
      const status = query.get("status") ?? "ready";
      const model = (id: string, name: string, voice: boolean) => ({
        description: `${name} description.`,
        download_size_mb: 2497,
        id,
        is_active: id === activeId,
        is_downloaded: id === activeId || id === minicpmId,
        is_downloading: id === pendingId,
        languages: {
          at_least: false,
          count: 119,
          includes_dialects: true,
          kind: "count",
          source: "https://qwenlm.github.io/blog/qwen3/",
        },
        memory_mb: 3127,
        name,
        partial_download_mb: id === gemmaId && id !== activeId ? 1200 : null,
        supports_thinking: false,
        supports_voice_commands: voice,
      });
      const models = [
        model(qwenId, "Qwen3 4B", true),
        model(gemmaId, "Gemma 4 E2B", false),
        model(minicpmId, "MiniCPM5-2B", false),
      ];
      const respond = state.respond;
      state.respond = (command, args) => {
        // The base responder records every invocation.
        const answer = respond(command, args);
        if (command === "get_polish_models") {
          return { models, selecting_model_id: pendingId };
        }
        if (command === "get_polish_status") {
          const active = models.find(({ id }) => id === activeId);
          return {
            message:
              status === "repair"
                ? "The local runtime could not start."
                : status,
            model: active && {
              download_size_mb: active.download_size_mb,
              id: active.id,
              name: active.name,
              supports_thinking: false,
              supports_voice_commands: active.supports_voice_commands,
            },
            state: status,
          };
        }
        if (command === "select_polish_model") {
          return query.has("failSelect")
            ? Promise.reject(new Error("Not enough disk space."))
            : new Promise(() => undefined);
        }
        return answer;
      };
      state.invokeDefaults.list_prompts = [];
    },
    { gemmaId: GEMMA_ID, minicpmId: MINICPM_ID, qwenId: QWEN_ID }
  );
});

test("the model in use states its footprint and where it runs", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Model");
  await expect(
    page.getByRole("article", { name: "Qwen3 4B", exact: true })
  ).toContainText("Qwen3 4B · In use");
  const facts = page.getByRole("definition");
  await expect(facts).toContainText([
    "2.5 GB",
    "3.1 GB while it runs",
    "119",
    "Only this model",
  ]);
  await expect(
    page.getByRole("list", { name: "Features that use the model" })
  ).toContainText("Meeting summaries");
});

test("an interrupted download resumes and shows its progress", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Model");
  const gemma = page.getByRole("article", { name: "Gemma 4 E2B" });
  await expect(gemma).toContainText("1.2 / 2.5 GB");
  await expect(gemma).toContainText("Download paused.");
  await gemma
    .getByRole("button", { name: "Resume Gemma 4 E2B", exact: true })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "select_polish_model"))
    .toEqual([`{"modelId":"${GEMMA_ID}"}`]);
  await emitTauriEvent(page, "model-download-progress", {
    downloaded: 750_000_000,
    model_id: GEMMA_ID,
    percentage: 30,
    total: 2_497_000_000,
  });
  await expect(gemma.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "30"
  );
});

test("voice commands point to a model that can run them", async ({ page }) => {
  await page.goto(`/?accessibility=granted&active=${GEMMA_ID}`);
  await openSettingsPage(page, "Selection", "Prompts");
  await expect(
    page.getByRole("switch", { name: "Voice commands" })
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "Voice commands need Qwen3 4B. Choose it in Selection › Model."
    )
  ).toBeVisible();
  expect(
    await invokedCommandPayloads(page, "change_voice_commands_setting")
  ).toEqual([]);
  await page.getByRole("button", { name: "Choose model", exact: true }).click();
  await expect(
    page
      .getByRole("navigation", { name: "Selection pages" })
      .getByRole("button", { name: "Model", exact: true })
  ).toHaveAttribute("aria-current", "page");
});

test("the language count links the developer's documentation", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Model");
  await page.getByRole("link", { name: "119", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "plugin:opener|open_url"))
    .toEqual([JSON.stringify({ url: "https://qwenlm.github.io/blog/qwen3/" })]);
});

test("a downloaded model is put to use, and a failed switch can be retried", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted&failSelect");
  await openSettingsPage(page, "Selection", "Model");
  await page
    .getByRole("button", { name: "Use MiniCPM5-2B", exact: true })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "select_polish_model"))
    .toEqual([`{"modelId":"${MINICPM_ID}"}`]);
  const minicpm = page.getByRole("article", { name: "MiniCPM5-2B" });
  await expect(minicpm.getByRole("alert")).toHaveText(
    "Couldn’t switch to MiniCPM5-2B. Try again."
  );
  await expect(
    minicpm.getByRole("button", { name: "Use MiniCPM5-2B", exact: true })
  ).toBeEnabled();
});

test("a model that failed to start offers Repair", async ({ page }) => {
  await page.goto("/?accessibility=granted&status=repair");
  await openSettingsPage(page, "Selection", "Model");
  const qwen = page.getByRole("article", { name: "Qwen3 4B" });
  await expect(qwen).toContainText("The local runtime could not start.");
  await qwen
    .getByRole("button", { name: "Repair Qwen3 4B", exact: true })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "repair_polish_model"))
    .toEqual(["{}"]);
});

test("while a candidate downloads, the other models wait", async ({ page }) => {
  await page.goto("/?accessibility=granted&pending");
  await openSettingsPage(page, "Selection", "Model");
  await emitTauriEvent(page, "model-download-progress", {
    downloaded: 500_000_000,
    model_id: GEMMA_ID,
    percentage: 20,
    total: 2_497_000_000,
  });
  await expect(
    page.getByRole("article", { name: "Gemma 4 E2B" }).getByRole("progressbar")
  ).toHaveAttribute("aria-valuenow", "20");
  // Busy: the ready model can't be switched to, so it is no longer a button.
  await expect(
    page.getByRole("article", { name: "MiniCPM5-2B", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Use MiniCPM5-2B", exact: true })
  ).toHaveCount(0);
  await expect(page.getByRole("article", { name: "Qwen3 4B" })).toContainText(
    "Qwen3 4B · In use"
  );
});
