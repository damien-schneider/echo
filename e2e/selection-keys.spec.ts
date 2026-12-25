import { invokedCommandPayloads, invokedCommands, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    state.invokeDefaults.list_prompts = [
      {
        id: "natural",
        instruction: "Fix spelling and grammar.",
        locked: true,
        name: "Natural",
      },
      {
        id: "translate",
        instruction: "Translate into French.",
        locked: false,
        name: "Translate",
      },
    ];
    const respond = state.respond;
    state.respond = (command, args) => {
      if (command === "plugin:store|get") {
        return [
          {
            bindings: {
              polish: {
                current_binding: "Alt+1",
                default_binding: "Alt+1",
                description: "Runs your Polish prompt on the selected text.",
                id: "polish",
                name: "Polish",
              },
              chat: {
                current_binding: "Alt+2",
                default_binding: "Alt+2",
                description: "Opens the chat with the selected text.",
                id: "chat",
                name: "Chat",
              },
            },
            polish_prompt: "natural",
          },
          true,
        ];
      }
      return respond(command, args);
    };
  });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Keys");
});

test("each key says what it does with the selection", async ({ page }) => {
  const keys = page.getByRole("group", { name: "Selection keys" });
  const polish = keys.getByRole("radio", { name: "Polish", exact: true });
  await expect(polish).toBeChecked();
  await expect(polish).toHaveAccessibleDescription(
    "Replaces the text you selected."
  );
  await expect(
    keys.getByRole("radio", { name: "Save", exact: true })
  ).toHaveAccessibleDescription("Keeps it in History.");
});

test("recording a new Polish shortcut suspends the others until it is saved", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Change Polish shortcut", exact: true })
    .click();
  await expect.poll(() => invokedCommands(page)).toContain("suspend_shortcuts");
  await page.keyboard.down("Alt");
  await page.keyboard.press("3");
  await page.keyboard.up("Alt");
  await expect
    .poll(() => invokedCommandPayloads(page, "change_binding"))
    .toEqual(['{"binding":"option+3","id":"polish"}']);
  await expect.poll(() => invokedCommands(page)).toContain("resume_shortcuts");
});

test("Escape leaves the shortcut as it was", async ({ page }) => {
  await page
    .getByRole("button", { name: "Change Polish shortcut", exact: true })
    .click();
  await expect(page.getByText("Press keys")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Change Polish shortcut", exact: true })
  ).toBeVisible();
  expect(await invokedCommandPayloads(page, "change_binding")).toEqual([]);
});

// The radio is visually hidden; people click its keycaps label.
const pickKey = (page: Page, key: string) =>
  page
    .getByRole("group", { name: "Selection keys" })
    .locator("label")
    .filter({ has: page.getByRole("radio", { name: key, exact: true }) })
    .click();

// The dev-only devtools pill covers the bottom right, where the listbox opens.
const choose = async (page: Page, option: string) => {
  await page.getByRole("option", { name: option, exact: true }).focus();
  await page.keyboard.press("Enter");
};

test("each key picks its own prompt", async ({ page }) => {
  await page
    .getByRole("region", { name: "Polish", exact: true })
    .getByRole("combobox", { name: "Prompt", exact: true })
    .click();
  await choose(page, "Translate");
  await expect
    .poll(() => invokedCommandPayloads(page, "set_polish_prompt"))
    .toEqual(['{"prompt":"translate"}']);

  await pickKey(page, "Chat");
  await page
    .getByRole("region", { name: "Chat", exact: true })
    .getByRole("combobox", { name: "Prompt", exact: true })
    .click();
  await choose(page, "Natural");
  await expect
    .poll(() => invokedCommandPayloads(page, "set_chat_prompt"))
    .toEqual(['{"prompt":"natural"}']);
});

test("Shift twice can be turned off from the Save key", async ({ page }) => {
  await pickKey(page, "Save");
  const save = page.getByRole("switch", {
    name: "Save selection with double Shift",
  });
  await expect(save).toBeChecked();
  await save.click();
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_double_shift_capture_setting")
    )
    .toEqual(['{"enabled":false}']);
});

test("a prompt in use opens in the Prompts editor", async ({ page }) => {
  await page
    .getByRole("list", { name: "Prompts in use" })
    .getByRole("button", { name: "Open Natural", exact: true })
    .click();
  await expect(
    page
      .getByRole("navigation", { name: "Selection pages" })
      .getByRole("button", { name: "Prompts", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("group", { name: "Edit Natural" })).toBeVisible();
});
