import {
  setupAppResponses,
  setupCommandResponder,
  setupIslandModeResponses,
  setupNotificationRequestResponses,
  setupPolishResponses,
} from "@e2e/harness/command-responder";
import { setupOverlaySurface } from "@e2e/harness/overlay-surface-fixture";
import {
  setupEventCommands,
  setupTauriInternals,
  setupTauriPlugins,
} from "@e2e/harness/tauri-internals";
import { setupEchoTestApi } from "@e2e/harness/test-api";
import {
  type OverlayNotchGeometry,
  setupEchoTestState,
  setupQueryState,
} from "@e2e/harness/test-state";
import { test as base, type Page } from "@playwright/test";

const installTauriHarness = async (page: Page) => {
  const setupScripts = [
    setupEchoTestState,
    setupQueryState,
    setupOverlaySurface,
    setupEventCommands,
    setupCommandResponder,
    setupAppResponses,
    setupPolishResponses,
    setupIslandModeResponses,
    setupNotificationRequestResponses,
    setupEchoTestApi,
    setupTauriInternals,
    setupTauriPlugins,
  ];
  const content = setupScripts
    .map((setup) => `(${setup.toString()})();`)
    .join("\n");
  await page.addInitScript({ content });
};

export const test = base.extend({
  page: async ({ page }, use) => {
    await installTauriHarness(page);
    await use(page);
  },
});

/// The HUD and the notification are two windows, so they are two pages here.
export const HUD_URL = "/src/overlay/index.html";
export const NOTIFICATION_URL = "/src/overlay/notification.html";

export const emitTauriEvent = (page: Page, event: string, payload: unknown) =>
  page.evaluate(
    ({ eventName, eventPayload }) => {
      window.__ECHO_TEST__.emit(eventName, eventPayload);
    },
    { eventName: event, eventPayload: payload }
  );

export const requestNotificationSurface = (
  page: Page,
  surface: "chat" | "panel" | "transcript"
) =>
  emitTauriEvent(page, "overlay-notification-request", {
    generation: 1,
    surface,
  });

export const holdChatReply = (page: Page) =>
  page.evaluate(() => window.__ECHO_TEST__.holdChatReply());

export const releaseChatReply = (page: Page) =>
  page.evaluate(() => window.__ECHO_TEST__.releaseChatReply());

export const invokedCommands = (page: Page) =>
  page.evaluate(() => [...window.__ECHO_TEST__.commands]);

export const invokedCommandPayloads = (page: Page, command: string) =>
  page.evaluate(
    (requestedCommand) =>
      window.__ECHO_TEST__.invocations
        .filter((invocation) => invocation.command === requestedCommand)
        .map((invocation) => JSON.stringify(invocation.args) ?? ""),
    command
  );

export const deferNextOverlayModePreflights = (page: Page, count: number) =>
  page.evaluate(
    (nextCount) =>
      window.__ECHO_TEST__.deferNextOverlayModePreflights(nextCount),
    count
  );

export const resolveOverlayModePreflight = (page: Page, index: number) =>
  page.evaluate(
    (preflightIndex) =>
      window.__ECHO_TEST__.resolveOverlayModePreflight(preflightIndex),
    index
  );

export const waitForOverlayModePreflights = (page: Page, count: number) =>
  page.waitForFunction(
    (minimum) =>
      window.__ECHO_TEST__.pendingOverlayModePreflightCount() >= minimum,
    count
  );

export const setOverlayAnchor = (page: Page, anchor: string) =>
  page.evaluate(
    (nextAnchor) => window.__ECHO_TEST__.setOverlayAnchor(nextAnchor),
    anchor
  );

export const setOverlayNotch = (
  page: Page,
  notch: OverlayNotchGeometry | null
) =>
  page.evaluate(
    (nextNotch) => window.__ECHO_TEST__.setOverlayNotch(nextNotch),
    notch
  );

export const setAccessibilityPermission = (page: Page, granted: boolean) =>
  page.evaluate(
    (nextPermission) =>
      window.__ECHO_TEST__.setAccessibilityPermission(nextPermission),
    granted
  );

export const setTauriPolishStatus = (page: Page, state: string) =>
  page.evaluate(
    (nextState) => window.__ECHO_TEST__.setPolishStatus(nextState),
    state
  );

// holding still is only provable over time; frames, not ms, so slow runners sample as much
export const waitForFrames = (page: Page, frames: number) =>
  page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        let left = count;
        const tick = () => {
          left -= 1;
          if (left <= 0) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
    frames
  );

export const waitForTauriListener = async (
  page: Page,
  event: string,
  count = 1
) => {
  await page.waitForFunction(
    ({ eventName, minimum }) =>
      window.__ECHO_TEST__.listenerCount(eventName) >= minimum,
    { eventName: event, minimum: count }
  );
  await page.waitForTimeout(50);
  await page.waitForFunction(
    ({ eventName, minimum }) =>
      window.__ECHO_TEST__.listenerCount(eventName) >= minimum,
    { eventName: event, minimum: count }
  );
};

/** What the settings file tells every window after each write; they then read it again. */
export const emitSettingsWritten = async (page: Page) => {
  await waitForTauriListener(page, "store://change");
  await emitTauriEvent(page, "store://change", {
    exists: true,
    key: "settings",
    path: "settings_store.json",
    resourceId: 1,
    value: null,
  });
};
