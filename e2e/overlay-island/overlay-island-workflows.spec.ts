import {
  emitTauriEvent,
  HUD_URL,
  invokedCommands,
  NOTIFICATION_URL,
  requestNotificationSurface,
  setTauriPolishStatus,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import { QWEN_ID } from "@e2e/harness/polish-models";
import { expect } from "@playwright/test";

const MIC_ENABLED_LINE = /Microphone enabled.*Press (Ctrl|⌃) Space again\./;

test("a failed recording action is reported through the notification", async ({
  page,
}) => {
  await page.goto(
    `${HUD_URL}?reject=start_transcription_from_overlay&polish=ready`
  );
  await page.getByRole("button", { name: "Start recording" }).click();

  await expect.poll(() => invokedCommands(page)).toContain("warn_from_overlay");
  const commands = await invokedCommands(page);
  expect(commands).not.toContain("hold_overlay_key");
});

test("a broken event bridge shows a persistent recovery message", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?rejectEvent=show-overlay&polish=ready`);

  await expect(page.getByRole("alert")).toHaveText(
    "The island lost its connection. Reopen Echo and try again."
  );
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(page.getByRole("alert")).toBeHidden();
});

test("a dismissed background download stays out of the HUD", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=ready`);
  await waitForTauriListener(page, "model-download-progress");
  const progress = {
    downloaded: 249_728_045,
    model_id: QWEN_ID,
    percentage: 10,
    total: 2_497_280_448,
  };
  await emitTauriEvent(page, "model-download-progress", progress);
  await expect(
    page.getByText("Downloading the language model… 10%")
  ).toBeVisible();

  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(
    page.getByText("Downloading the language model… 10%")
  ).toBeHidden();
  await emitTauriEvent(page, "model-download-progress", {
    ...progress,
    percentage: 11,
  });
  await expect(
    page.getByText("Downloading the language model… 11%")
  ).toBeHidden();
});

test("a transient warning dismisses locally without cancelling work", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=ready`);
  await waitForTauriListener(page, "show-overlay");
  await emitTauriEvent(page, "show-overlay", {
    message: "No selected text was copied",
    state: "warning",
  });

  await expect(page.getByText("No selected text was copied")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss notification" }).click();
  await expect(page.getByText("No selected text was copied")).toBeHidden();
  const commands = await invokedCommands(page);
  expect(commands).not.toContain("cancel_operation");
  expect(commands).not.toContain("hold_overlay_key");
});

test("a coded notice reads in the island's words and names the key the user set", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) =>
      command === "plugin:store|get"
        ? [
            {
              bindings: {
                transcribe: {
                  current_binding: "ctrl+space",
                  default_binding: "option+space",
                  description: "Converts your speech into text.",
                  id: "transcribe",
                  name: "Transcribe",
                },
              },
            },
            true,
          ]
        : respond(command, args);
  });
  await page.goto(`${NOTIFICATION_URL}?polish=ready`);
  await waitForTauriListener(page, "show-overlay");
  await emitTauriEvent(page, "show-overlay", {
    message: "Microphone enabled. Press the shortcut again.",
    notice: { code: "microphone_enabled" },
    state: "tool",
  });

  await expect(page.getByRole("status")).toContainText(MIC_ENABLED_LINE);
});

test("missing Polish opens download progress, failure, and retry states", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=not_downloaded`);
  await waitForTauriListener(page, "model-download-progress", 2);
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "panel");

  const panel = page.getByRole("dialog", { name: "Language model" });
  await expect(panel).toBeVisible();
  await expect(panel).toHaveJSProperty("tagName", "DIALOG");
  await expect(page.getByRole("heading", { name: "Polish" })).toBeVisible();
  await page.getByRole("button", { name: "Download 2.5 GB" }).click();
  await emitTauriEvent(page, "model-download-progress", {
    downloaded: 624_320_112,
    model_id: QWEN_ID,
    percentage: 25,
    total: 2_497_280_448,
  });
  await expect(
    page.getByRole("progressbar", { name: "Language model download" })
  ).toHaveAttribute("aria-valuenow", "25");

  await emitTauriEvent(page, "model-download-failed", QWEN_ID);
  await expect(page.getByRole("alert")).toContainText(
    "Download failed. Check your connection, then retry."
  );
  await page.getByRole("button", { name: "Repair Polish" }).click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("repair_polish_model");
});

test("download completion becomes ready without polishing stale text", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=not_downloaded`);
  await waitForTauriListener(page, "model-verification-started");
  await waitForTauriListener(page, "model-download-complete", 2);
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "panel");
  await page.getByRole("button", { name: "Download 2.5 GB" }).click();

  await emitTauriEvent(page, "model-verification-started", QWEN_ID);
  await expect(
    page.getByRole("heading", { name: "Verifying Polish" })
  ).toBeVisible();

  await setTauriPolishStatus(page, "ready");
  await emitTauriEvent(page, "polish-status-changed", {
    message: "Polish is ready",
    state: "ready",
  });
  await emitTauriEvent(page, "model-download-complete", QWEN_ID);
  await expect(
    page.getByRole("heading", { name: "Polish ready" })
  ).toBeVisible();
  expect(await invokedCommands(page)).not.toContain("run_polish_from_overlay");
});

test("shortcut recording replaces a passive model panel with activity", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=not_downloaded`);
  await waitForTauriListener(page, "show-overlay");
  await waitForTauriListener(page, "hide-overlay");
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "panel");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Close the language model panel" })
  ).not.toBeFocused();

  await emitTauriEvent(page, "show-overlay", "recording");

  await expect(
    page.getByRole("region", { name: "Echo activity" })
  ).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("set_overlay_notification_mode");

  await page.mouse.move(0, 0);
  await emitTauriEvent(page, "hide-overlay", null);
  await expect(page.getByRole("dialog")).toBeHidden();
  // Nothing left to say: the window folds back into the notch and stands down.
  await expect
    .poll(() => invokedCommands(page))
    .toContain("hide_overlay_notification");
});

test("model panel close works without capturing idle Escape", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=not_downloaded`);
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "panel");
  await expect(page.getByRole("dialog")).toBeVisible();

  await page
    .getByRole("button", { name: "Close the language model panel" })
    .click();

  await expect(page.getByRole("dialog")).toBeHidden();
  const commands = await invokedCommands(page);
  expect(commands).not.toContain("hold_overlay_key");
});

test("a held transcript steps aside on its own, sooner once it is copied", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=ready`);
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "transcript");

  const panel = page.getByRole("dialog", {
    name: "Dictated text Echo couldn’t place",
  });
  await expect(panel).toBeVisible();
  await page.waitForTimeout(2500);
  await expect(panel).toBeVisible();

  await page.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  await expect(panel).toBeHidden({ timeout: 3500 });
});

test("a panel's actions end on the close glyph's column, as far in as its leading glyph", async ({
  page,
}) => {
  await page.goto(`${NOTIFICATION_URL}?polish=ready`);
  await waitForTauriListener(page, "overlay-notification-request");
  await requestNotificationSurface(page, "transcript");
  const panel = page.getByRole("dialog", {
    name: "Dictated text Echo couldn’t place",
  });
  await expect(panel).toBeVisible();

  const edges = await panel.evaluate((element) => {
    const rightOf = (selector: string) =>
      element.querySelector(selector)?.getBoundingClientRect().right ??
      Number.NaN;
    const bounds = element.getBoundingClientRect();
    const lead = element.querySelector("svg")?.getBoundingClientRect();
    return {
      closeGlyph: rightOf(".echo-island-close svg"),
      copy: rightOf('[data-variant="surface"]'),
      leadInset: (lead?.left ?? Number.NaN) - bounds.left,
      rightInset: bounds.right - rightOf('[data-variant="surface"]'),
    };
  });

  expect(Math.abs(edges.copy - edges.closeGlyph)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(edges.rightInset - edges.leadInset)).toBeLessThanOrEqual(0.5);
});
