import {
  emitTauriEvent,
  invokedCommandPayloads,
  NOTIFICATION_URL,
  requestNotificationSurface,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import {
  frameDrift,
  requiredBox,
  settledFrame,
} from "@e2e/overlay-island/overlay-island-probe";
import { expect, type Page } from "@playwright/test";
import { z } from "zod";

const INPUT_COMMAND = "set_overlay_notification_input_box";
const FRAMES_OF_A_MORPH = 60;
const PIXEL = 1;

const BoxSchema = z.object({
  height: z.number(),
  width: z.number(),
  x: z.number(),
  y: z.number(),
});
const InputSchema = z.object({
  island: BoxSchema.nullable(),
  origin: z.object({ x: z.number(), y: z.number() }),
});
type Box = z.infer<typeof BoxSchema>;

const island = (page: Page) =>
  page.locator('[data-component="echo-island-morph"]');

const lastInput = async (page: Page) => {
  const payload = (await invokedCommandPayloads(page, INPUT_COMMAND)).at(-1);
  return payload === undefined ? null : InputSchema.parse(JSON.parse(payload));
};

const isDrawnInside = (drawn: Box, input: Box) =>
  drawn.x >= input.x - PIXEL &&
  drawn.y >= input.y - PIXEL &&
  drawn.x + drawn.width <= input.x + input.width + PIXEL &&
  drawn.y + drawn.height <= input.y + input.height + PIXEL;

// what each frame drew, beside the input the window had at that moment
const watchFrames = async (page: Page) => {
  const frames = await page.evaluate(
    ({ command, count }) =>
      new Promise<{ drawn: string; input: string | undefined }[]>((resolve) => {
        const seen: { drawn: string; input: string | undefined }[] = [];
        const look = () => {
          const shell = document.querySelector(
            '[data-component="echo-island-morph"]'
          );
          const sent = window.__ECHO_TEST__.invocations.filter(
            (invocation) => invocation.command === command
          );
          if (shell) {
            seen.push({
              drawn: JSON.stringify(shell.getBoundingClientRect()),
              input: JSON.stringify(sent.at(-1)?.args),
            });
          }
          if (seen.length >= count) {
            resolve(seen);
            return;
          }
          requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      }),
    { command: INPUT_COMMAND, count: FRAMES_OF_A_MORPH }
  );
  return frames.map(({ drawn, input }) => ({
    drawn: BoxSchema.parse(JSON.parse(drawn)),
    input: input === undefined ? null : InputSchema.parse(JSON.parse(input)),
  }));
};

const openNotification = async (page: Page, query = "") => {
  await page.goto(`${NOTIFICATION_URL}?polish=ready${query}`);
  await waitForTauriListener(page, "show-overlay");
  await waitForTauriListener(page, "overlay-notification-request");
};

const expectInputOnIsland = async (page: Page) => {
  const drawn = await settledFrame(island(page));
  await expect
    .poll(async () => {
      const input = (await lastInput(page))?.island;
      return input ? frameDrift(input, drawn) : null;
    })
    .toBeLessThan(PIXEL);
  return drawn;
};

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`a recording takes clicks only where it is drawn (motion: ${reducedMotion})`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await openNotification(page);
    await emitTauriEvent(page, "show-overlay", "recording");

    const drawn = await expectInputOnIsland(page);
    expect(drawn.width).toBeLessThan(page.viewportSize()?.width ?? 0);
  });
}

const LONG_REPLY = "A reply that needs more than one line of the chat. "
  .repeat(8)
  .trim();

const askForLongReply = async (page: Page) => {
  await page.getByPlaceholder("Ask anything").fill("What is this?");
  await page.keyboard.press("Enter");
};

for (const { from, grow, name } of [
  { from: "chat", grow: askForLongReply, name: "a reply grows the chat" },
  {
    from: "panel",
    grow: (page: Page) => requestNotificationSurface(page, "chat"),
    name: "the chat replaces the model panel",
  },
] as const) {
  test(`${name}: the island takes clicks everywhere it is drawn`, async ({
    page,
  }) => {
    await openNotification(
      page,
      `&chatReply=${encodeURIComponent(LONG_REPLY)}`
    );
    await requestNotificationSurface(page, from);
    const small = await expectInputOnIsland(page);

    const watched = watchFrames(page);
    await grow(page);
    const frames = await watched;

    expect(frames.some(({ drawn }) => drawn.height > small.height + 20)).toBe(
      true
    );
    for (const { drawn, input } of frames) {
      const takesClicks =
        input === null ||
        input.island === null ||
        isDrawnInside(drawn, input.island);
      expect(takesClicks, JSON.stringify({ drawn, input })).toBe(true);
    }
    await expectInputOnIsland(page);
  });
}

test("a window that moves around a still island is told where the island is now", async ({
  page,
}) => {
  await openNotification(page);
  await emitTauriEvent(page, "show-overlay", "recording");
  await expectInputOnIsland(page);
  const viewport = page.viewportSize() ?? { height: 0, width: 0 };

  await emitTauriEvent(page, "overlay-notification-surface", {
    anchor: "top",
    island: {
      height: viewport.height - 8,
      width: viewport.width - 8,
      x: 34,
      y: 4,
    },
    notch: null,
    presentation: "bar",
    window: { x: -30, y: 0 },
  });

  await expect
    .poll(async () => (await lastInput(page))?.origin)
    .toEqual({ x: -30, y: 0 });
  const drawn = await requiredBox(island(page));
  await expectInputOnIsland(page);
  expect(drawn.x).toBeGreaterThan(30);
});

test("the next message starts with the whole window", async ({ page }) => {
  await openNotification(page);
  await emitTauriEvent(page, "show-overlay", "recording");
  await expectInputOnIsland(page);

  await emitTauriEvent(page, "hide-overlay", null);
  await expect(island(page)).toHaveCount(0);

  expect((await lastInput(page))?.island).toBeNull();
});
