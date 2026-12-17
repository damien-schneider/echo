import { setAccessibilityPermission, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const permissionTitle = "Accessibility access is not active for this build";
const permissionCheckCommand =
  "plugin:macos-permissions|check_accessibility_permission";
const permissionRequestCommand =
  "plugin:macos-permissions|request_accessibility_permission";

// Dictate › Record walks through missing permissions itself, so the banner is checked on General.
const openEcho = async (page: Page, query = "") => {
  await page.goto(`/${query}`);
  await openSettingsPage(page, "General", "Island");
};

const showDeniedPermissionCard = async (page: Page) => {
  await openEcho(page);
  await expect(page.getByText(permissionTitle)).toBeVisible();
};

const failNextAccessibilityChecks = (page: Page, count: number) =>
  page.evaluate(
    (failureCount) =>
      window.__ECHO_TEST__.failNextAccessibilityChecks(failureCount),
    count
  );

const deferNextAccessibilityChecks = (page: Page, count: number) =>
  page.evaluate(
    (checkCount) =>
      window.__ECHO_TEST__.deferNextAccessibilityChecks(checkCount),
    count
  );

const resolveAccessibilityCheck = (
  page: Page,
  index: number,
  granted: boolean
) =>
  page.evaluate(
    ({ checkIndex, isGranted }) =>
      window.__ECHO_TEST__.resolveAccessibilityCheck(checkIndex, isGranted),
    { checkIndex: index, isGranted: granted }
  );

const waitForPendingAccessibilityChecks = (page: Page, count: number) =>
  page.waitForFunction(
    (checkCount) =>
      window.__ECHO_TEST__.pendingAccessibilityCheckCount() === checkCount,
    count
  );

// The microphone gate renders its own "Try again" card; target the Accessibility one.
const expectRetryCard = async (page: Page, title: string) => {
  const card = page.getByRole("alert").filter({ hasText: title });
  await expect(card).toBeVisible();
  await expect(card.getByRole("button", { name: "Try again" })).toBeVisible();
};

test("accepts a valid permission result on initial mount", async ({ page }) => {
  await openEcho(page, "?accessibility=granted");

  await expect(page.getByText(permissionTitle)).toBeHidden();
});

test("explains how to refresh a stale rebuilt development identity", async ({
  page,
}) => {
  await showDeniedPermissionCard(page);

  await expect(
    page.getByText(
      "If a development entry is already enabled, remove it and add the rebuilt executable again."
    )
  ).toBeVisible();
});

test("rechecks access when the Echo window regains focus", async ({ page }) => {
  await showDeniedPermissionCard(page);
  await setAccessibilityPermission(page, true);

  await page.evaluate(() => window.dispatchEvent(new Event("focus")));

  await expect(page.getByText(permissionTitle)).toBeHidden();
});

test("rechecks access when the document becomes visible", async ({ page }) => {
  await showDeniedPermissionCard(page);
  await setAccessibilityPermission(page, true);

  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange"))
  );

  await expect(page.getByText(permissionTitle)).toBeHidden();
});

test("keeps checking after requesting access until this build is trusted", async ({
  page,
}) => {
  await showDeniedPermissionCard(page);
  await page
    .getByRole("button", { name: "Request Accessibility Access" })
    .click();
  await expect(
    page.getByText("Waiting for Accessibility access")
  ).toBeVisible();

  await setAccessibilityPermission(page, true);

  await expect(page.getByText("Waiting for Accessibility access")).toBeHidden({
    timeout: 3000,
  });
});

test("recovers when a verification check fails transiently", async ({
  page,
}) => {
  await showDeniedPermissionCard(page);
  await failNextAccessibilityChecks(page, 1);
  await setAccessibilityPermission(page, true);

  await page
    .getByRole("button", { name: "Request Accessibility Access" })
    .click();

  await expect(page.getByText(permissionTitle)).toBeHidden({ timeout: 3000 });
});

test("shows denied state when the latest check reports revoked access", async ({
  page,
}) => {
  await openEcho(page, "?accessibility=granted");
  await expect(page.getByText(permissionTitle)).toBeHidden();
  await setAccessibilityPermission(page, false);

  await page.evaluate(() => window.dispatchEvent(new Event("focus")));

  await expect(page.getByText(permissionTitle)).toBeVisible();
});

test("ignores an older granted response after a newer denied response", async ({
  page,
}) => {
  await openEcho(page, "?accessibility=granted");
  await expect(page.getByText(permissionTitle)).toBeHidden();
  await deferNextAccessibilityChecks(page, 2);

  await page.evaluate(() => {
    window.dispatchEvent(new Event("focus"));
    window.dispatchEvent(new Event("focus"));
  });
  await waitForPendingAccessibilityChecks(page, 2);
  await resolveAccessibilityCheck(page, 1, false);
  await expect(page.getByText(permissionTitle)).toBeVisible();

  await resolveAccessibilityCheck(page, 0, true);
  await expect(page.getByText(permissionTitle)).toBeVisible();
});

test("shows a retry state when checking access fails", async ({ page }) => {
  await openEcho(page, `?reject=${encodeURIComponent(permissionCheckCommand)}`);

  await expectRetryCard(page, "Couldn’t check Accessibility access");
});

test("shows an actionable error when access cannot be requested", async ({
  page,
}) => {
  await openEcho(
    page,
    `?reject=${encodeURIComponent(permissionRequestCommand)}`
  );
  await expect(page.getByText(permissionTitle)).toBeVisible();

  await page
    .getByRole("button", { name: "Request Accessibility Access" })
    .click();

  await expectRetryCard(page, "Couldn’t request Accessibility access");
});

test("rejects a malformed native permission response", async ({ page }) => {
  await openEcho(page, "?accessibility=invalid");

  await expect(
    page.getByText("Couldn’t check Accessibility access")
  ).toBeVisible();
});

test("Dictate's setup steps replace the banner for the access they ask for", async ({
  page,
}) => {
  await page.goto("/?accessibility=denied");
  await expect(
    page.getByText("step before your first dictation")
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open System Settings" })
  ).toBeVisible();
  await expect(page.getByText(permissionTitle)).toBeHidden();

  await openSettingsPage(page, "General", "Island");
  await expect(page.getByText(permissionTitle)).toBeVisible();
});
