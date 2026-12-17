import { expect, type Page } from "@playwright/test";

/** Opens a sub-page through the notch tabs and the rail, the way a person would. */
export const openSettingsPage = async (
  page: Page,
  tab: string,
  subPage: string
) => {
  await page
    .getByRole("tablist", { name: "Sections" })
    .getByRole("tab", { name: tab, exact: true })
    .click();
  const item = page
    .getByRole("navigation", { name: `${tab} pages` })
    .getByRole("button", { name: subPage, exact: true });
  await item.click();
  await expect(item).toHaveAttribute("aria-current", "page");
};
