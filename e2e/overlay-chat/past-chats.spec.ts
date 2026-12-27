import { invokedCommandPayloads, NOTIFICATION_URL, test } from "@e2e/fixtures";
import { expect, type Page } from "@playwright/test";

const MESSAGE_BOX = /Ask/;
const VISA_CHAT = /^What do I need/;
const LOST_CHAT = /^Lost chat/;

const VISA = {
  context: { source: "selection", text: "Embassy form", rest: null },
  messages: [
    { content: "What do I need?", id: "q1", role: "user" },
    { content: "Two photos", id: "a1", role: "assistant" },
  ],
  prompt: null,
};

/** One past chat about a visa, that can be read and deleted; another whose content is lost. */
const keepPastChats = (visa: string) => {
  const state = window.__ECHO_TEST_STATE__;
  const now = Math.floor(Date.now() / 1000);
  let chats = [
    { id: 7, title: "What do I need?", updated_at: now },
    { id: 8, title: "Lost chat", updated_at: now - 86_400 },
  ];
  const idIn = (args: unknown) =>
    typeof args === "object" && args !== null && "id" in args ? args.id : null;
  state.exactResponses.set("list_chats", () => chats);
  state.exactResponses.set("read_chat", (args) =>
    idIn(args) === 7 ? visa : "not a chat"
  );
  state.exactResponses.set("delete_chat", (args) => {
    chats = chats.filter((chat) => chat.id !== idIn(args));
    return null;
  });
  state.exactResponses.set("save_chat", (args) => idIn(args) ?? 9);
};

const openChat = async (page: Page) => {
  await page.addInitScript(keepPastChats, JSON.stringify(VISA));
  await page.goto(
    `${NOTIFICATION_URL}?polish=ready&notificationRequest=chat&selectedContext=Something%20else`
  );
};

const ask = async (page: Page, question: string) => {
  await page.getByPlaceholder(MESSAGE_BOX).fill(question);
  await page.keyboard.press("Enter");
};

const lastSaved = async (page: Page) =>
  JSON.parse((await invokedCommandPayloads(page, "save_chat")).at(-1) ?? "{}");

test("a chat is kept after each answer, as one chat", async ({ page }) => {
  await openChat(page);
  await ask(page, "What is this?");
  await expect.poll(async () => (await lastSaved(page)).id).toBeNull();
  await ask(page, "And then?");

  await expect.poll(async () => (await lastSaved(page)).id).toBe(9);
  const saved = await lastSaved(page);
  expect(saved.title).toBe("What is this?");
  expect(JSON.parse(saved.content).messages).toHaveLength(4);
});

test("a past chat goes on about the text it was about", async ({ page }) => {
  await openChat(page);
  await page.getByRole("button", { name: "Past chats" }).click();
  await page.getByRole("button", { name: VISA_CHAT }).click();

  await expect(page.getByText("Two photos")).toBeVisible();
  await expect(page.getByText("Embassy form")).toBeVisible();
  await expect(page.getByPlaceholder(MESSAGE_BOX)).toBeFocused();

  await ask(page, "Which size?");
  await expect.poll(async () => (await lastSaved(page)).id).toBe(7);
  const [sent] = await invokedCommandPayloads(page, "chat_with_polish_model");
  expect(sent).toContain("Embassy form");
  expect(sent).not.toContain("Something else");
});

test("a past chat that can’t be read says so and the list stays", async ({
  page,
}) => {
  await openChat(page);
  await page.getByRole("button", { name: "Past chats" }).click();
  await page.getByRole("button", { name: LOST_CHAT }).click();

  await expect(page.getByRole("alert")).toContainText(
    "Couldn’t open this chat. Try again."
  );
  await expect(page.getByRole("dialog", { name: "Past chats" })).toBeVisible();
});

test("a past chat is deleted on the second click", async ({ page }) => {
  await openChat(page);
  await page.getByRole("button", { name: "Past chats" }).click();
  const row = page.getByRole("listitem").filter({ hasText: "Lost chat" });
  await row.getByRole("button", { name: "Delete Lost chat" }).click();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "click again to confirm" }).click();

  await expect(row).toHaveCount(0);
  await expect(page.getByRole("button", { name: VISA_CHAT })).toBeVisible();
});

test("Escape goes back from the past chats, then from the prompts, then closes", async ({
  page,
}) => {
  await openChat(page);
  const input = page.getByPlaceholder(MESSAGE_BOX);
  await page.getByRole("button", { name: "Past chats" }).click();
  const list = page.getByRole("dialog", { name: "Past chats" });
  await expect(list).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
  await expect(input).toBeFocused();

  await page.keyboard.type("/");
  const prompts = page.getByRole("listbox", { name: "Prompts" });
  await expect(prompts).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(prompts).toHaveCount(0);
  await expect(input).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(input).toHaveCount(0);
});

test("a new chat forgets the last one and asks nothing", async ({ page }) => {
  await openChat(page);
  await ask(page, "What is this?");
  await expect(page.getByText("Qwen3 4B reply")).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();

  await expect(page.locator("[data-chat-role]")).toHaveCount(0);
  await ask(page, "Another thing");
  await expect
    .poll(async () => (await lastSaved(page)).title)
    .toBe("Another thing");
  expect((await lastSaved(page)).id).toBeNull();
});

test("a chat too long for the model shows where it stopped reading", async ({
  page,
}) => {
  await openChat(page);
  await ask(page, "First question");
  await expect(page.getByText("Qwen3 4B reply")).toBeVisible();
  await page.evaluate(() => {
    window.__ECHO_TEST_STATE__.chatLeftOut = 2;
  });
  await ask(page, "Second question");

  const notice = page.getByText("Echo no longer reads what’s above.");
  await expect(notice).toBeVisible();
  await expect(
    page.locator('[data-chat-role="user"]').filter({ has: notice })
  ).toContainText("Second question");
});

test("a question asked over the past chats shows its answer", async ({
  page,
}) => {
  await openChat(page);
  await page.getByRole("button", { name: "Past chats" }).click();
  await ask(page, "What is this?");

  await expect(page.getByRole("dialog", { name: "Past chats" })).toHaveCount(0);
  await expect(page.getByText("Qwen3 4B reply")).toBeVisible();
});
