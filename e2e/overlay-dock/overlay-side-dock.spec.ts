import {
  emitTauriEvent,
  invokedCommands,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import {
  pointNative,
  requiredBox,
} from "@e2e/overlay-island/overlay-island-probe";
import { expect, type Locator, type Page } from "@playwright/test";
import {
  dockSilhouettePath,
  residentOutline,
} from "@/features/overlay-controls/motion/dock-silhouette";

// The default placement docks the HUD to the right edge.
const sideDockUrl = "/src/overlay/index.html";

const actionNames = [
  "Start recording",
  "Open Echo chat",
  "Polish selected text",
  "Open Echo settings",
] as const;

const actionBoxes = (page: Page) =>
  Promise.all(
    actionNames.map((name) => requiredBox(page.getByRole("button", { name })))
  );

const silhouetteOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).clipPath);

// every frame for about 200 ms, so a change that never comes is still watched for
const silhouettesOverFrames = (locator: Locator) =>
  locator.evaluate(async (element) => {
    const samples = new Set<string>();
    for (let frame = 0; frame < 12; frame += 1) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      samples.add(getComputedStyle(element).clipPath);
    }
    return [...samples];
  });

const grabTheGrip = async (page: Page) => {
  const grip = page.getByRole("button", { name: "Move the island" });
  await page.locator(".echo-island-resident").hover();
  await grip.dispatchEvent("pointerdown", {
    button: 0,
    isPrimary: true,
    pointerType: "mouse",
  });
  await expect
    .poll(async () =>
      (await invokedCommands(page)).includes(
        "begin_recording_overlay_snap_preview"
      )
    )
    .toBe(true);
};

test("a side dock stacks round, separated actions across its full width", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await expect(
    page.getByRole("button", { name: "Open Echo actions" })
  ).toHaveCount(0);
  const toolbar = page.getByRole("toolbar", { name: "Echo actions" });
  await expect(toolbar).toBeVisible();
  await expect(toolbar).toHaveAttribute("aria-orientation", "vertical");
  const morph = page.locator(".echo-island-morph");
  // attached to the edge: no ring, square on the screen side
  await expect(morph).toHaveCSS("box-shadow", "none");
  await expect(morph).toHaveCSS("border-top-right-radius", "0px");
  await expect(morph).toHaveCSS("border-bottom-right-radius", "0px");
  const grip = page.getByRole("button", { name: "Move the island" });
  await expect(grip).toHaveAttribute("data-live", "true");
  await expect(grip.locator("svg")).toBeVisible();
  await expect(grip.locator("svg")).toHaveCSS("rotate", "none");
  for (const name of actionNames) {
    const action = page.getByRole("button", { name });
    await expect(action).toHaveCSS("box-shadow", "none");
    await expect(action).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }

  const panel = await requiredBox(page.locator(".echo-island-resident-panel"));
  const panelMiddle = panel.x + panel.width / 2;
  const boxes = await actionBoxes(page);
  for (const [index, box] of boxes.entries()) {
    expect(box.width, `${actionNames[index]} is round`).toBe(box.height);
    // 28px icon buttons in the 48px dock
    expect(box.width).toBe(28);
    expect(panel.width).toBe(48);
    expect(Math.abs(box.x + box.width / 2 - panelMiddle)).toBeLessThanOrEqual(
      0.5
    );
    const next = boxes[index + 1];
    if (next) {
      expect(next.y - (box.y + box.height)).toBeGreaterThan(0);
    }
  }
  const restingGrip = await requiredBox(grip);
  const lastAction = boxes.at(-1);
  if (!lastAction) {
    throw new Error("Side dock has no actions");
  }
  const contentMiddle = (restingGrip.y + lastAction.y + lastAction.height) / 2;
  expect(
    Math.abs(contentMiddle - (panel.y + panel.height / 2))
  ).toBeLessThanOrEqual(1);

  // The dock keeps one size: hovering it must not shift the icons being aimed at.
  const restingMorph = await requiredBox(morph);
  await grip.hover();
  await page.waitForTimeout(260);
  expect(await requiredBox(morph)).toEqual(restingMorph);
  expect(await requiredBox(grip)).toEqual(restingGrip);
  expect(await actionBoxes(page)).toEqual(boxes);
});

test("a side dock keeps settings in its column and one silhouette under the pointer", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "overlay-pointer");
  const morph = page.locator(".echo-island-morph");
  const settings = page
    .getByRole("toolbar", { name: "Echo actions" })
    .getByRole("button", { name: "Open Echo settings" });

  await pointNative(page, false);
  await expect(settings).toBeVisible();
  const resting = await silhouetteOf(morph);
  expect(resting).toBe(
    dockSilhouettePath({
      anchor: "right",
      height: 190,
      width: 48,
      ...residentOutline(
        { anchor: "right", presentation: "docked" },
        "actions"
      ),
    })
  );

  await pointNative(page, true);
  expect(await silhouettesOverFrames(morph)).toEqual([resting]);

  await settings.click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("open_settings_from_overlay");
});

test("a lifted island keeps the HUD's own face, minus the edge", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  const root = page.locator(".recording-overlay-root");
  const morph = page.locator(".echo-island-morph");
  await expect.poll(() => silhouetteOf(morph)).toContain("path");
  const face = () =>
    morph.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        background: style.backgroundColor,
        boxShadow: style.boxShadow,
      };
    });
  const docked = await face();
  const frame = await morph.evaluate((element) => {
    if (!(element instanceof HTMLElement)) {
      throw new Error("Island morph is not an HTML element");
    }
    return { height: element.offsetHeight, width: element.offsetWidth };
  });

  await grabTheGrip(page);

  await expect(root).toHaveAttribute("data-dragging", "true");
  // shoulders melt into a pill instead of being switched off — a silhouette swap mid-drag would snap
  await expect
    .poll(() => silhouetteOf(morph))
    .toBe(
      dockSilhouettePath({
        anchor: "right",
        height: frame.height,
        isLifted: true,
        width: frame.width,
        ...residentOutline(
          { anchor: "right", presentation: "docked" },
          "compact"
        ),
      })
    );
  // no drag ring: the lifted island is the same surface the user grabbed
  expect(await face()).toEqual(docked);
  await expect(
    page.getByRole("button", { name: "Move the island" })
  ).toBeVisible();
  const actions = page.locator(".echo-island-resident-actions");
  await expect(actions).toHaveJSProperty("inert", true);
  for (const item of await page.locator(".echo-island-action-item").all()) {
    await expect(item).toHaveCSS("opacity", "1");
  }
});

test("the pointer release keeps the island lifted until Rust lands it", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "overlay-drag-settled");
  await grabTheGrip(page);
  const root = page.locator(".recording-overlay-root");

  await page.evaluate(() => {
    window.dispatchEvent(new PointerEvent("pointerup"));
  });

  await expect
    .poll(async () =>
      (await invokedCommands(page)).includes(
        "snap_recording_overlay_to_nearest_edge"
      )
    )
    .toBe(true);
  // settling before the window lands would grow the shoulders mid-air
  await expect(root).toHaveAttribute("data-dragging", "true");
  await emitTauriEvent(page, "overlay-drag-settled", null);
  await expect(root).toHaveAttribute("data-dragging", "false");
});

interface Landing {
  anchor: string;
  windowY: number;
}

// Rust publishes the landed surface, then settles — sampled every frame in window space
const sampleLanding = (page: Page, landing: Landing) =>
  page.evaluate(async ({ anchor, windowY }) => {
    const morph = document.querySelector(".echo-island-morph");
    if (!(morph instanceof HTMLElement)) {
      throw new Error("Island morph is missing");
    }
    const read = () => {
      const box = morph.getBoundingClientRect();
      const xs = [
        ...getComputedStyle(morph).clipPath.matchAll(/(-?[\d.]+) -?[\d.]+/g),
      ].map((match) => Number(match[1]));
      return {
        center: { x: box.x + box.width / 2, y: box.y + box.height / 2 },
        outline: (Math.max(...xs) - Math.min(...xs)) / morph.offsetWidth,
      };
    };
    const state = window.__ECHO_TEST_STATE__;
    state.overlayAnchor = anchor;
    const landed = state.buildOverlaySurface(state.overlayMode);
    const before = read();
    const samples = [before];
    window.__ECHO_TEST__.emit("overlay-surface", {
      ...(typeof landed === "object" ? landed : {}),
      window: { x: 0, y: windowY },
    });
    window.__ECHO_TEST__.emit("overlay-drag-settled", null);
    for (let frame = 0; frame < 20; frame += 1) {
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => resolve());
      });
      samples.push(read());
    }
    return {
      drift: Math.max(
        ...samples.map(({ center }) =>
          Math.hypot(center.x - before.center.x, center.y - before.center.y)
        )
      ),
      narrowestOutline: Math.min(...samples.map(({ outline }) => outline)),
    };
  }, landing);

test("a drop lands with its window instead of replaying the trip", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "overlay-drag-settled");
  await grabTheGrip(page);

  // the window was carried 300px up; the island must stay put inside it
  const { drift } = await sampleLanding(page, {
    anchor: "right",
    windowY: -300,
  });

  expect(drift).toBeLessThanOrEqual(1);
});

test("a drop on the far edge swaps the outline instead of squeezing it", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "overlay-drag-settled");
  await grabTheGrip(page);

  const { narrowestOutline } = await sampleLanding(page, {
    anchor: "left",
    windowY: 0,
  });

  expect(narrowestOutline).toBeGreaterThan(0.9);
});

test("a native drop settles the drag the webview never saw end", async ({
  page,
}) => {
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "overlay-drag-settled");
  await grabTheGrip(page);
  const root = page.locator(".recording-overlay-root");
  await expect(root).toHaveAttribute("data-dragging", "true");

  await emitTauriEvent(page, "overlay-drag-settled", null);

  await expect(root).toHaveAttribute("data-dragging", "false");
  expect(
    (await invokedCommands(page)).includes(
      "snap_recording_overlay_to_nearest_edge"
    )
  ).toBe(false);
});

test("while recording, the dock's record button shows the live voice wave instead of a filled disc and offers the check when pointed at", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(sideDockUrl);
  await waitForTauriListener(page, "show-overlay");
  await waitForTauriListener(page, "mic-level");
  await emitTauriEvent(page, "show-overlay", "recording");

  const stop = page.getByRole("button", { name: "Stop recording" });
  const mark = stop.locator(".echo-finish-mark");
  await expect(mark).toHaveAttribute("data-stage", "wave");
  await expect(stop.locator("svg")).toHaveCount(1);
  await expect(stop).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");

  const wave = mark.locator(".echo-finish-mark-live");
  const shape = () => wave.evaluate((path) => path.getAttribute("d"));
  const quiet = await shape();
  await emitTauriEvent(page, "mic-level", [0.9]);
  await expect.poll(shape).not.toBe(quiet);

  await stop.hover();
  await expect(mark).toHaveAttribute("data-stage", "check");
});
