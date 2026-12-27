import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Locator, type Page } from "@playwright/test";

const PROMPTS = [
  {
    id: "correct",
    instruction: "Fix only certain spelling, grammar and punctuation errors.",
    locked: true,
    name: "Correct",
  },
  {
    id: "translate",
    instruction: "Translate into French.",
    locked: false,
    name: "Translate",
  },
  {
    id: "long",
    instruction: Array.from(
      { length: 8 },
      (_, index) => `Line ${index + 1} of a prompt that wraps and goes on.`
    ).join("\n"),
    locked: false,
    name: "Long",
  },
];

interface Answer {
  elapsed_ms: number;
  text: string;
}

declare global {
  interface Window {
    __PROMPT_TRIES__: {
      answer: (value: Answer | null) => void;
      fail: (reason: string) => void;
    }[];
  }
}

const EDITOR_CHUNK = /code-field/;
const RUN_FAILURE =
  /Couldn’t run it\. Try again\.\s*The model ran out of memory/;
const CLIPBOARD_TAG = /\{\{clipboard\}\}/;
const EXAMPLE_START = "hey sarah um i think";
const RESULT: Answer = {
  elapsed_ms: 1240,
  text: "Hey Sarah, I think we should have moved the meeting to Tuesday at 3. Can you let the team know before lunch?",
};

const openPrompts = async (page: Page, model = "ready") => {
  await page.addInitScript((prompts) => {
    const state = window.__ECHO_TEST_STATE__;
    window.__PROMPT_TRIES__ = [];
    const library = [...prompts];
    const copyOf = (args: unknown) => JSON.parse(JSON.stringify(args));
    state.exactResponses.set("list_prompts", () => [...library]);
    state.exactResponses.set("add_prompt", (args) => {
      const added = { id: "prompt_9", locked: false, ...copyOf(args) };
      library.push(added);
      return added;
    });
    state.exactResponses.set("update_prompt", (args) => {
      const saved = copyOf(args);
      const index = library.findIndex(({ id }) => id === saved.id);
      library[index] = { ...saved, locked: false };
      return null;
    });
    state.exactResponses.set("try_prompt", (args) => {
      if (copyOf(args).draft === null) {
        for (const { answer } of window.__PROMPT_TRIES__) {
          answer(null);
        }
        return null;
      }
      return new Promise((answer, fail) => {
        window.__PROMPT_TRIES__.push({ answer, fail });
      });
    });
  }, PROMPTS);
  await page.goto(`/?polish=${model}`);
  await openSettingsPage(page, "Selection", "Prompts");
};

const openEditor = async (page: Page, button: string, group: string) => {
  await page.getByRole("button", { name: button, exact: true }).click();
  const editor = page.getByRole("group", { name: group, exact: true });
  await expect(editor.getByLabel("Name")).toBeFocused();
  await expect(editor.getByLabel("Instruction")).toBeVisible();
  return editor;
};

const answerLastTry = (page: Page, answer: Answer) =>
  page.evaluate(
    (value) => window.__PROMPT_TRIES__.at(-1)?.answer(value),
    answer
  );

const instructionOf = (editor: Locator) => editor.getByLabel("Instruction");

test("⌘↩ runs the unsaved draft and marks what it changed", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  const instruction = instructionOf(editor);
  await instruction.fill("Fix every mistake.");
  await instruction.press("ControlOrMeta+Enter");

  await expect(editor.getByLabel("An example")).toHaveValue(
    new RegExp(`^${EXAMPLE_START}`)
  );
  await expect(instruction).toBeFocused();
  await expect(instruction).toHaveText("Fix every mistake.");
  const [request] = await invokedCommandPayloads(page, "try_prompt");
  expect(JSON.parse(request ?? "")).toEqual({
    draft: {
      framing: "selection",
      instruction: "Fix every mistake.",
      level: null,
      text: expect.stringContaining(EXAMPLE_START),
    },
  });

  await answerLastTry(page, RESULT);
  await expect(editor.getByText("1.2 s")).toBeVisible();
  await expect(editor.locator("del").filter({ hasText: "of" })).toBeVisible();
  await expect(editor.locator("ins").filter({ hasText: "have" })).toBeVisible();

  await instruction.fill("Fix every mistake, gently.");
  await expect(
    editor.getByText("Result before your last change")
  ).toBeVisible();
  expect(await invokedCommandPayloads(page, "update_prompt")).toEqual([]);
});

test("a prompt used in dictation is tried on the last one, as speech", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_history_entries = [
      {
        file_name: "last.wav",
        id: 1,
        saved: false,
        timestamp: 1_766_600_000,
        title: "Last dictation",
        transcription_text: "see you monday um at noon",
      },
    ];
  });
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  await editor.getByRole("button", { name: "Dictation" }).click();
  await editor.getByRole("button", { name: "Try it" }).click();
  await expect(editor.getByLabel("Your last dictation")).toHaveValue(
    "see you monday um at noon"
  );
  const [request] = await invokedCommandPayloads(page, "try_prompt");
  expect(JSON.parse(request ?? "").draft).toMatchObject({
    framing: "speech",
    text: "see you monday um at noon",
  });
});

test("the field holds its height while it loads, grows, then scrolls", async ({
  page,
}) => {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(EDITOR_CHUNK, async (route) => {
    await held;
    await route.continue();
  });
  await openPrompts(page);
  await page.getByRole("button", { name: "Edit Long", exact: true }).click();
  const editor = page.getByRole("group", { name: "Edit Long" });
  const frame = editor.locator("[data-field-kind=input-group]");
  const heightOf = async () => (await frame.boundingBox())?.height ?? 0;
  await expect(frame).toContainText("Line 1 ");
  const waiting = await heightOf();
  release();
  await expect(instructionOf(editor)).toBeVisible();
  expect(await heightOf()).toBe(waiting);

  await instructionOf(editor).fill("Line\n".repeat(80));
  const full = await heightOf();
  expect(full).toBeGreaterThan(waiting);
  expect(full).toBeLessThan(330);
});

test("a try can be stopped, and says why it failed", async ({ page }) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Open Correct", "Edit Correct");
  await editor.getByRole("button", { name: "Try it" }).click();
  const stop = editor.getByRole("button", { name: "Stop" });
  await expect(stop).toBeFocused();
  await stop.click();
  await expect(editor.getByRole("button", { name: "Try it" })).toBeFocused();
  const [first, second] = await invokedCommandPayloads(page, "try_prompt");
  expect(JSON.parse(first ?? "").draft.level).toBe("correct");
  expect(second).toBe('{"draft":null}');

  await editor.getByRole("button", { name: "Try it" }).click();
  await page.evaluate(() =>
    window.__PROMPT_TRIES__.at(-1)?.fail("The model ran out of memory")
  );
  await expect(editor.getByRole("alert")).toHaveText(RUN_FAILURE);
});

test("closing the editor stops the model", async ({ page }) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  await editor.getByRole("button", { name: "Try it" }).click();
  await editor.press("Escape");
  await expect
    .poll(async () => (await invokedCommandPayloads(page, "try_prompt")).at(-1))
    .toBe('{"draft":null}');
});

test("trying without a model leads to the page that has one", async ({
  page,
}) => {
  await openPrompts(page, "not_downloaded");
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  await editor.getByRole("button", { name: "Try it" }).click();
  await editor.getByRole("button", { name: "Choose model" }).click();
  await expect(
    page
      .getByRole("navigation", { name: "Selection pages" })
      .getByRole("button", { name: "Model", exact: true })
  ).toHaveAttribute("aria-current", "page");
  expect(await invokedCommandPayloads(page, "try_prompt")).toEqual([]);
});

test("a built-in duplicates into a prompt of your own", async ({ page }) => {
  await openPrompts(page);
  const builtin = await openEditor(page, "Open Correct", "Edit Correct");
  await builtin.getByRole("button", { name: "Duplicate" }).click();
  const copy = page.getByRole("group", { name: "Edit Correct copy" });
  await expect(copy.getByLabel("Name")).toBeFocused();
  await expect(copy).toBeInViewport();
  await expect(instructionOf(copy)).toHaveText(PROMPTS[0]?.instruction ?? "");
  await instructionOf(copy).fill("Fix errors. Never touch my commas.");
  await instructionOf(copy).press("ControlOrMeta+s");
  await expect(copy).toHaveCount(0);
  await expect(
    page.getByText("Fix errors. Never touch my commas.")
  ).toBeVisible();
});

test("typing {{ offers the variables and an unknown one is explained", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  const instruction = instructionOf(editor);
  await instruction.fill("Write for ");
  await instruction.press("End");
  await instruction.pressSequentially("{{");
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options).toHaveCount(3);
  await instruction.pressSequentially("ap");
  await expect(options).toHaveCount(1);
  await instruction.press("Enter");
  await expect(instruction).toHaveText("Write for {{app}}");
  await expect(options).toHaveCount(0);

  await instruction.pressSequentially(", be {{tone}}");
  await expect(instruction).toHaveAccessibleDescription(
    "Echo doesn’t know {{tone}}. It fills in {{app}}, {{date}} and {{clipboard}}."
  );
});

test("Esc closes the variable list first, then the editor", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  await editor.getByRole("button", { name: "Variable" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(editor).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
});

test("Tab leaves the instruction, undo stays in it, and find opens there", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  const instruction = instructionOf(editor);
  await page.keyboard.press("Tab");
  await expect(instruction).toBeFocused();
  await page.keyboard.press("ControlOrMeta+ArrowDown");
  await page.keyboard.type(" Be brief.");
  await expect(instruction).toHaveText("Translate into French. Be brief.");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(instruction).toHaveText("Translate into French.");

  await page.keyboard.press("ControlOrMeta+f");
  await expect(editor.getByLabel("Find")).toBeFocused();
  await page.keyboard.type("French");
  await page.keyboard.press("Escape");
  await expect(instruction).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(editor.getByRole("button", { name: "Variable" })).toBeFocused();
});

test("leaving with unsaved text keeps it, says so, and can drop it", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "Edit Translate", "Edit Translate");
  await editor.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  const row = page.getByRole("button", { name: "Translate", exact: true });
  await expect(row).toBeFocused();

  await page.keyboard.press("Enter");
  await instructionOf(editor).fill("Translate into German.");
  await instructionOf(editor).press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.reload();
  await openSettingsPage(page, "Selection", "Prompts");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await row.click();
  await expect(instructionOf(editor)).toHaveText("Translate into German.");
  await editor.getByRole("button", { name: "Close" }).click();

  const discard = page.getByRole("button", { name: "Discard Translate" });
  await discard.click();
  await discard.click();
  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  await expect(row).toBeFocused();
  expect(await invokedCommandPayloads(page, "update_prompt")).toEqual([]);
});

test("a new prompt starts from a template and survives being left", async ({
  page,
}) => {
  await openPrompts(page);
  const editor = await openEditor(page, "New prompt", "New prompt");
  await editor.getByRole("button", { name: "Reply", exact: true }).click();
  await expect(editor.getByLabel("Name")).toHaveValue("Reply");
  await expect(instructionOf(editor)).toHaveText(CLIPBOARD_TAG);
  await expect(instructionOf(editor)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.getByText("Not created yet")).toBeVisible();
  const discard = page.getByRole("button", { name: "Discard Reply" });
  await discard.click();
  await discard.click();
  await expect(page.getByText("Not created yet")).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "Your prompts" })
      .getByRole("button", { name: "New prompt" })
  ).toBeFocused();
});
