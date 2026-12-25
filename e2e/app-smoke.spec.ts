import { emitTauriEvent, test, waitForTauriListener } from "@e2e/fixtures";
import { expect } from "@playwright/test";

test("app shell renders without crashing", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#root")).toBeAttached();
  await page.waitForFunction(
    () => {
      const root = document.querySelector("#root");
      return root !== null && root.children.length > 0;
    },
    { timeout: 15_000 }
  );
});

test("an error dialog Echo can't read still opens, and the window keeps working", async ({
  page,
}) => {
  await page.goto("/");
  await waitForTauriListener(page, "show-error-dialog");
  await emitTauriEvent(page, "show-error-dialog", {
    message: { not: "text" },
  });
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Echo hit a problem")).toBeVisible();
  await expect(
    dialog.getByText("Echo couldn’t read the details of this problem.")
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("a crash outside a page leaves a way back, not a blank window", async ({
  page,
}) => {
  await page.addInitScript(() => {
    // the shell's scroll areas measure themselves as the window first paints
    window.ResizeObserver = class extends ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        super(callback);
        throw new Error("ResizeObserver is unavailable");
      }
    };
  });
  await page.goto("/");
  const crash = page
    .getByRole("alert")
    .filter({ hasText: "Echo couldn’t show this window" });
  await expect(crash).toBeVisible();
  await expect(
    crash.getByRole("button", { name: "Reload Echo", exact: true })
  ).toBeVisible();
  await expect(
    crash.getByRole("button", { name: "Try again", exact: true })
  ).toBeVisible();
});

test("a corrupt settings file still opens Echo with the settings it can read", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) =>
      command === "plugin:store|get"
        ? [
            {
              bindings: { transcribe: { current_binding: 42 } },
              history_limit: "twenty",
              push_to_talk: true,
            },
            true,
          ]
        : respond(command, args);
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Echo couldn’t show this window")).toBeHidden();
});
