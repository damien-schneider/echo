import { expect, test } from "@playwright/test";

test("mobile navigation closes on a tap outside it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const navigation = page.getByRole("button", { name: "Toggle navigation" });
  await navigation.click();
  await expect(page.locator("#echo-navigation")).toBeVisible();
  await page.mouse.click(40, 600);
  await expect(navigation).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#echo-navigation")).not.toBeAttached();
});

test("unknown pages answer 404 with a heading and a way home", async ({
  page,
}) => {
  for (const path of ["/nope", "/blog/nope", "/vs/nope"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "This page doesn’t exist." })
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Back to the home page" })
    ).toBeVisible();
  }
});

test("every page points its canonical link at itself", async ({ page }) => {
  for (const path of ["/faq", "/vs/otter-ai", "/blog"]) {
    await page.goto(path);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://echo-app.site${path}`
    );
  }
});

test("the footer leads to the legal notice, which names the publisher and the host", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("contentinfo")
    .getByRole("link", { name: "Legal notice" })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Legal notice" })
  ).toBeVisible();
  const notice = page.getByRole("main");
  await expect(notice).toContainText("SIRET 979 931 888 00023");
  await expect(notice).toContainText("OVH SAS");
});

test("robots may list the pages that name the publisher", async ({ page }) => {
  for (const path of ["/legal", "/privacy", "/terms"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
  }
});
