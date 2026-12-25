import { expect, type Page, test } from "@playwright/test";
import { formatMegabytes, totalDefaultMegabytes } from "@/data/models";

const DARK_CLASS = /dark/;
const HERO_TITLE = /Speak into any app/;
const MODELS_TITLE = /A model for each job/;
const DARK_PAGE = "rgb(11, 11, 12)";
const LIGHT_PAGE = "rgb(244, 244, 245)";

function pageBackground(page: Page) {
  return page
    .locator("body")
    .evaluate((body) => getComputedStyle(body).backgroundColor);
}

test("website follows the system theme and the toggle overrides it", async ({
  page,
}, testInfo) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(DARK_CLASS);
  const theme = page
    .getByRole("button", { name: "Toggle color theme" })
    .first();
  await expect(theme).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { level: 1, name: HERO_TITLE })
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download for Mac" })
  ).toBeVisible();
  expect(await pageBackground(page)).toBe(DARK_PAGE);
  await page.screenshot({ path: testInfo.outputPath("website-dark.png") });
  await theme.click();
  await expect(page.locator("html")).not.toHaveClass(DARK_CLASS);
  await expect(theme).toHaveAttribute("aria-pressed", "false");
  expect(await pageBackground(page)).toBe(LIGHT_PAGE);
  await page.screenshot({ path: testInfo.outputPath("website-light.png") });
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(DARK_CLASS);
  await expect(
    page.locator('[data-control-ui="button"]').first()
  ).toBeVisible();
});

test("FAQ accordions can be operated by keyboard", async ({ page }) => {
  await page.goto("/faq");
  const question = page.getByRole("button", {
    name: "What is Echo?",
    exact: true,
  });
  await question.focus();
  const expanded = await question.getAttribute("aria-expanded");
  await page.keyboard.press("Enter");
  await expect(question).toHaveAttribute(
    "aria-expanded",
    expanded === "true" ? "false" : "true"
  );
});

test("FAQ search shows an empty state that can be cleared", async ({
  page,
}) => {
  await page.goto("/faq");
  const search = page.getByRole("searchbox", { name: "Search questions" });
  await search.fill("no such question here");
  await expect(page.getByText("No questions match your search.")).toBeVisible();
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(search).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "What is Echo?", exact: true })
  ).toBeVisible();
});

test("models section sums the default downloads", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  const models = page.locator("#models");
  await expect(
    models.getByRole("heading", { level: 2, name: MODELS_TITLE })
  ).toBeVisible();
  await expect(
    models.getByText(formatMegabytes(totalDefaultMegabytes)).first()
  ).toBeVisible();
  await models.screenshot({ path: testInfo.outputPath("models.png") });
});

test("landing FAQ opens the first answer and toggles others", async ({
  page,
}) => {
  await page.goto("/");
  const faq = page.locator("#faq");
  const first = faq.getByRole("button", {
    name: "Does anything leave my computer?",
  });
  await expect(first).toHaveAttribute("aria-expanded", "true");
  const free = faq.getByRole("button", { name: "Is Echo really free?" });
  await free.click();
  await expect(free).toHaveAttribute("aria-expanded", "true");
  await expect(faq.getByText("There is no account")).toBeVisible();
});

test("mobile navigation has a reachable toggle and closes with Escape", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const navigation = page.getByRole("button", { name: "Toggle navigation" });
  await navigation.click();
  await expect(navigation).toHaveAttribute("aria-expanded", "true");
  await page
    .locator("#echo-navigation")
    .getByRole("link", { name: "FAQ", exact: true })
    .focus();
  await page.keyboard.press("Escape");
  await expect(navigation).toHaveAttribute("aria-expanded", "false");
  await expect(navigation).toBeFocused();
  await expect(page.locator("#echo-navigation")).not.toBeAttached();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("website-mobile.png") });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true);
});
