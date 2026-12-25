import { test } from "@e2e/fixtures";
import { requiredBox } from "@e2e/overlay-island-probe";
import { expect, type Page } from "@playwright/test";

// A piece may sit a rounded pixel away from its neighbour, never further.
const SEAM_TOLERANCE = 1;

const openNotch = async (page: Page) => {
  await page.goto("/?accessibility=granted");
  await expect(page.getByRole("tablist", { name: "Sections" })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
};

const notchTab = (page: Page, name: string) =>
  page
    .getByRole("tablist", { name: "Sections" })
    .getByRole("tab", { name, exact: true });

/** Clicks a tab and reads where the notch and its tabs are on each frame after it. */
const framesOfOpening = (page: Page, name: string) =>
  notchTab(page, name).evaluate(async (tab) => {
    const notch = tab.closest(".dark");
    const pieces = notch?.querySelectorAll("[data-notch-piece]");
    const [shoulder, bar, bump] = pieces ?? [];
    const first = notch?.querySelector('[role="tab"]');
    const gear = notch?.querySelector('[role="tab"]:last-of-type');
    if (!(tab instanceof HTMLElement && shoulder && bar && bump && first)) {
      throw new Error("The notch is missing a piece");
    }
    const read = () => {
      const bumpBox = bump.getBoundingClientRect();
      const barBox = bar.getBoundingClientRect();
      return {
        barLeft: barBox.left,
        barRight: barBox.right,
        bumpLeft: bumpBox.left,
        firstTab: first.getBoundingClientRect().left,
        gearFromBump: (gear?.getBoundingClientRect().left ?? 0) - bumpBox.left,
        pillLeft:
          notch
            ?.querySelector('[aria-selected="true"] .notch-pill')
            ?.getBoundingClientRect().left ?? 0,
        pillWidth:
          notch
            ?.querySelector('[aria-selected="true"] .notch-pill')
            ?.getBoundingClientRect().width ?? 0,
        shoulderLeft: shoulder.getBoundingClientRect().left,
        shoulderRight: shoulder.getBoundingClientRect().right,
      };
    };
    const frames = [read()];
    tab.click();
    const start = performance.now();
    while (performance.now() - start < 700) {
      await new Promise(requestAnimationFrame);
      frames.push(read());
    }
    return frames;
  });

type NotchFrame = Awaited<ReturnType<typeof framesOfOpening>>[number];

const strictlyBetween = (values: readonly number[]) => {
  const from = values.at(0) ?? 0;
  const to = values.at(-1) ?? 0;
  const [low, high] = [Math.min(from, to), Math.max(from, to)];
  return values.filter((value) => value > low + 1 && value < high - 1).length;
};

/** How far a part strays beyond the straight way from its first to its last position. */
const farthestOutside = (values: readonly number[]) => {
  const from = values.at(0) ?? 0;
  const to = values.at(-1) ?? 0;
  return Math.max(
    Math.min(from, to) - Math.min(...values),
    Math.max(...values) - Math.max(from, to)
  );
};

for (const [from, to] of [
  ["General", "History"],
  ["Selection", "General"],
  ["Meetings", "Dictate"],
] as const) {
  test(`the notch glides from ${from} to ${to} in one piece`, async ({
    page,
  }) => {
    await openNotch(page);
    await framesOfOpening(page, from);
    const frames = await framesOfOpening(page, to);
    const moving: (keyof NotchFrame)[] = [
      "shoulderLeft",
      "bumpLeft",
      "firstTab",
      "pillLeft",
      "pillWidth",
    ];
    for (const part of moving) {
      const seen = strictlyBetween(frames.map((frame) => frame[part]));
      expect(seen, `${part} passes through the middle`).toBeGreaterThan(2);
      const stray = farthestOutside(frames.map((frame) => frame[part]));
      expect(stray, `${part} never backs off its path`).toBeLessThan(1);
    }
    const gearAtRest = frames.at(-1)?.gearFromBump ?? 0;
    for (const frame of frames) {
      expect(frame.barLeft - frame.shoulderRight).toBeLessThan(SEAM_TOLERANCE);
      expect(frame.bumpLeft - frame.barRight).toBeLessThan(SEAM_TOLERANCE);
      expect(Math.abs(frame.gearFromBump - gearAtRest)).toBeLessThan(
        SEAM_TOLERANCE
      );
    }
  });
}

test("the notch changes at once with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openNotch(page);
  const frames = await framesOfOpening(page, "General");
  expect(strictlyBetween(frames.map((frame) => frame.shoulderLeft))).toBe(0);
});

test("the pill lands on the open tab", async ({ page }) => {
  await openNotch(page);
  const tab = notchTab(page, "Selection");
  const pill = page.locator(".notch-pill");
  // Each click lands while the glide before it is still running.
  await tab.click();
  await notchTab(page, "Meetings").click();
  await tab.click();
  await expect(pill).toHaveCount(1);
  await expect
    .poll(async () => {
      const [lit, open] = await Promise.all([
        requiredBox(pill),
        requiredBox(tab),
      ]);
      return Math.abs(lit.x - open.x) + Math.abs(lit.width - open.width);
    })
    .toBeLessThan(0.5);
});
