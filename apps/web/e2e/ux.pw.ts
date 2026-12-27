import { expect, type Locator, test } from "@playwright/test";

const routes = [
  "/",
  "/faq",
  "/vs",
  "/vs/otter-ai",
  "/blog",
  "/blog/best-offline-speech-to-text-apps-2026",
  "/legal",
  "/privacy",
  "/license",
  "/terms",
  "/roadmap",
  "/contributing",
];

test("no page scrolls sideways on a phone", async ({ page }) => {
  await page.setViewportSize({ height: 844, width: 390 });
  for (const route of routes) {
    await page.goto(route);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow, route).toBeLessThanOrEqual(0);
  }
});

test("the hero island never covers the header", async ({ page }) => {
  for (const width of [1280, 1366, 1440, 1536]) {
    await page.setViewportSize({ height: 900, width });
    await page.goto("/");
    const covered = await page.evaluate(() =>
      [...document.querySelectorAll("header a, header button")]
        .filter((control) => control.getBoundingClientRect().width > 0)
        .filter((control) => {
          const box = control.getBoundingClientRect();
          const hit = document.elementFromPoint(
            box.left + box.width / 2,
            box.top + box.height / 2
          );
          return !(hit && control.contains(hit));
        })
        .map((control) => control.textContent?.trim())
    );
    expect(covered, `at ${width}px`).toEqual([]);
  }
});

// Infinite CSS animations still running inside a root: a paused or off-screen demo has none.
const runningLoops = (root: Locator) =>
  root.evaluate((element) =>
    element
      .getAnimations({ subtree: true })
      .filter(
        (animation) =>
          animation.effect?.getTiming().iterations ===
            Number.POSITIVE_INFINITY && animation.playState === "running"
      )
      .map((animation) =>
        animation instanceof CSSAnimation ? animation.animationName : "?"
      )
  );

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("pausing a demo stops every loop inside it", async ({ page }) => {
    await page.goto("/");
    const demos = page.locator("[data-demo]");
    const count = await demos.count();
    for (let position = 0; position < count; position += 1) {
      const demo = demos.nth(position);
      await demo.scrollIntoViewIfNeeded();
      const pause = demo.getByRole("button", { name: "Pause the animation" });
      await expect(pause).toBeVisible();
      await pause.click();
      await expect(demo).toHaveAttribute("data-playing", "false");
      expect(await runningLoops(demo)).toEqual([]);
    }
  });

  test("demos out of view run no loops", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    expect(await runningLoops(page.locator("body"))).toEqual([]);
  });

  test("filtering the FAQ glides the content below instead of jumping", async ({
    page,
  }) => {
    await page.goto("/faq");
    const below = page.getByText("Still have a question?");
    // Sampling starts before the click, so the first frame of the change is measured too.
    const sampling = below.evaluate(
      (element) =>
        new Promise<number[]>((resolve) => {
          const tops: number[] = [];
          const sample = () => {
            tops.push(element.getBoundingClientRect().top);
            if (tops.length < 90) {
              requestAnimationFrame(sample);
            } else {
              resolve(tops);
            }
          };
          requestAnimationFrame(sample);
        })
    );
    await page.getByRole("tab", { name: "Privacy" }).click();
    const tops = await sampling;
    const steps = tops.slice(1).map((top, frame) => (tops[frame] ?? top) - top);
    const travel = steps.reduce((sum, step) => sum + step, 0);
    expect(travel).toBeGreaterThan(100);
    expect(steps.filter((step) => step > 1).length).toBeGreaterThanOrEqual(3);
    expect(Math.max(...steps)).toBeLessThan(travel * 0.7);
  });
});

test("the mobile menu keeps focus inside and hands it to the section it opens", async ({
  page,
}) => {
  await page.setViewportSize({ height: 844, width: 390 });
  await page.goto("/");
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  const menu = page.locator("#echo-navigation");
  await expect(menu).toBeVisible();
  for (let stop = 0; stop < 10; stop += 1) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(50);
    expect(
      await menu.evaluate((element) => element.contains(document.activeElement))
    ).toBe(true);
  }
  await menu.getByRole("link", { name: "Meetings" }).click();
  await expect(page.locator("#meetings")).toBeFocused();
});
