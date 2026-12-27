import {
  emitSettingsWritten,
  invokedCommandPayloads,
  invokedCommands,
  NOTIFICATION_URL,
  test,
} from "@e2e/fixtures";
import { expect, type Page } from "@playwright/test";

const MESSAGE_BOX = /Ask/;

const OPENED = { findings: null, message: "Opened Slack", succeeded: true };
const READ = {
  findings: "From the user's notes:\n\n[Visa]\nTwo photos",
  message: "Read in your notes: Visa",
  succeeded: true,
};
const FAILED = {
  findings: null,
  message: "Couldn’t open Slak: no installed app has that name",
  succeeded: false,
};

const openChat = async (page: Page, runs: unknown[], extra = "") => {
  const tools = encodeURIComponent(JSON.stringify(runs));
  await page.goto(
    `${NOTIFICATION_URL}?polish=ready&notificationRequest=chat&chatTools=${tools}${extra}`
  );
};

const ask = async (page: Page, question: string) => {
  await page.getByPlaceholder(MESSAGE_BOX).fill(question);
  await page.getByRole("button", { name: "Send" }).click();
};

const answer = (page: Page) => page.locator('[data-chat-role="assistant"]');

test("an order is done without a sentence about it", async ({ page }) => {
  await openChat(page, [OPENED]);
  await ask(page, "Open Slack");

  await expect(answer(page).getByRole("listitem")).toHaveText("Opened Slack");
  await expect(page.getByRole("button", { name: "Send" })).toBeVisible();
  expect(await invokedCommands(page)).not.toContain("chat_with_polish_model");
  await expect(page.getByRole("button", { name: "Answer again" })).toHaveCount(
    0
  );
});

test("an order that failed says why and can be tried again", async ({
  page,
}) => {
  await openChat(page, [FAILED]);
  await ask(page, "Open Slak");

  await expect(answer(page).getByRole("listitem")).toHaveText(
    "Failed: Couldn’t open Slak: no installed app has that name"
  );
  await page.getByRole("button", { name: "Answer again" }).click();
  await expect
    .poll(
      async () => (await invokedCommandPayloads(page, "run_chat_tools")).length
    )
    .toBe(2);
});

test("an answer built on the user’s notes shows them and reads them", async ({
  page,
}) => {
  await openChat(page, [READ], "&selectedContext=Embassy");
  await ask(page, "What do I need for the visa?");

  await expect(answer(page).getByRole("listitem")).toHaveText(
    "Read in your notes: Visa"
  );
  await expect(answer(page)).toContainText("Qwen3 4B reply");
  const [asked] = await invokedCommandPayloads(page, "run_chat_tools");
  expect(JSON.parse(asked ?? "{}").request).toEqual({
    earlier: null,
    last_answer: null,
    question: "What do I need for the visa?",
    selection: "Embassy",
  });
  const [sent] = await invokedCommandPayloads(page, "chat_with_polish_model");
  expect(JSON.parse(sent ?? "{}").messages.at(-1).content).toContain(
    "Two photos"
  );
});

test("the last question goes back to the message box with the up arrow", async ({
  page,
}) => {
  await openChat(page, []);
  await ask(page, "What is this?");
  await expect(answer(page)).toContainText("Qwen3 4B reply");

  const input = page.getByPlaceholder(MESSAGE_BOX);
  await input.press("ArrowUp");

  await expect(input).toHaveValue("What is this?");
  await expect(input).toBeFocused();
  await expect(page.locator("[data-chat-role]")).toHaveCount(0);
});

test("emptying the box gives the last question and its answer back", async ({
  page,
}) => {
  await openChat(page, []);
  await ask(page, "What is this?");
  await expect(answer(page)).toContainText("Qwen3 4B reply");

  const input = page.getByPlaceholder(MESSAGE_BOX);
  await input.press("ArrowUp");
  await expect(answer(page)).toHaveCount(0);
  await input.fill("");

  await expect(answer(page)).toContainText("Qwen3 4B reply");
});

test("an answer stopped after a reading keeps the reading and waits for nothing", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.exactResponses.set(
      "chat_with_polish_model",
      () => new Promise(() => undefined)
    );
  });
  await openChat(page, [READ]);
  await ask(page, "What do I need for the visa?");
  await expect(page.getByText("Answering…")).toBeVisible();
  await page.getByRole("button", { name: "Stop" }).click();

  await expect(page.getByText("Answering…")).toHaveCount(0);
  await expect(answer(page).getByRole("listitem")).toHaveText(
    "Read in your notes: Visa"
  );
});

test("a tool made in Settings is offered in a chat already open", async ({
  page,
}) => {
  await openChat(page, []);
  const input = page.getByPlaceholder(MESSAGE_BOX);
  await input.fill("/start");
  await expect(page.getByText("Nothing has this name.")).toBeVisible();

  await page.evaluate(() => {
    const steps = [{ kind: "open_app", name: "Slack" }];
    const tools = [{ id: "t", name: "Start my day", steps, used_when: "" }];
    const own_tool_packs = [{ enabled: true, id: "w", name: "Work", tools }];
    window.__ECHO_TEST_STATE__.exactResponses.set("plugin:store|get", () => [
      { bindings: {}, own_tool_packs },
      true,
    ]);
  });
  await emitSettingsWritten(page);

  await expect(
    page.getByRole("option", { name: "Start my day" })
  ).toBeVisible();
});

test("asking again keeps the draft being typed", async ({ page }) => {
  await openChat(page, []);
  await ask(page, "What is this?");
  await expect(answer(page)).toContainText("Qwen3 4B reply");

  const input = page.getByPlaceholder(MESSAGE_BOX);
  await input.fill("And then");
  await page.getByRole("button", { name: "Answer again" }).click();

  await expect
    .poll(
      async () =>
        (await invokedCommandPayloads(page, "chat_with_polish_model")).length
    )
    .toBe(2);
  await expect(input).toHaveValue("And then");
  await expect(answer(page)).toHaveCount(1);
});

test("an answer is copied as it was written", async ({ context, page }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await openChat(page, []);
  await ask(page, "What is this?");

  await page.getByRole("button", { name: "Copy answer" }).click();

  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "Qwen3 4B reply"
  );
});

const seedOwnTools = (page: Page) =>
  page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    const step = (link: string) => ({ kind: "open_link", link });
    const tool = (id: string, name: string, link: string) => ({
      id,
      name,
      steps: [step(link)],
      used_when: "",
    });
    const pack = {
      enabled: true,
      id: "work",
      name: "Work",
      tools: [
        tool("morning", "Start my day", "https://linear.app"),
        tool("task", "New task", "things:///add?title={text}"),
      ],
    };
    state.respond = (command, args) =>
      command === "plugin:store|get"
        ? [
            {
              audio_feedback: true,
              bindings: {},
              own_tool_packs: [pack],
              push_to_talk: true,
            },
            true,
          ]
        : respond(command, args);
  });

test("a tool of the user runs from the / menu", async ({ page }) => {
  await seedOwnTools(page);
  await openChat(page, [{ ...OPENED, message: "Ran Start my day" }]);
  const box = page.getByPlaceholder(MESSAGE_BOX);
  await box.fill("/sta");

  const choice = page.getByRole("option", { name: "Start my day" });
  await expect(choice).toContainText("Opens linear.app");
  await box.press("Enter");

  await expect(answer(page).getByRole("listitem")).toHaveText(
    "Ran Start my day"
  );
  const [sent] = await invokedCommandPayloads(page, "run_chat_tools");
  expect(JSON.parse(sent ?? "{}").request.question).toBe("Start my day");
});

test("a tool that needs words waits for them in the message box", async ({
  page,
}) => {
  await seedOwnTools(page);
  await openChat(page, [OPENED]);
  const box = page.getByPlaceholder(MESSAGE_BOX);
  await box.fill("/task");
  await page.getByRole("option", { name: "New task" }).click();

  await expect(box).toHaveValue("New task: ");
  await expect(box).toBeFocused();
  expect(await invokedCommands(page)).not.toContain("run_chat_tools");
});
