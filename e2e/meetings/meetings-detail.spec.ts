import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { serveRecordings } from "@e2e/harness/recording";
import { seedMeetings } from "@e2e/meetings/past-meetings";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Page } from "@playwright/test";

const DESIGN_REVIEW_ENTRY = /^Design review: island v2/;
const MARKDOWN_FILE = /\.md$/;

const openDesignReview = async (page: Page) => {
  await openSettingsPage(page, "Meetings", "Past");
  await page.getByRole("button", { name: DESIGN_REVIEW_ENTRY }).click();
  return page.getByRole("article", { name: "Design review: island v2" });
};

test("a past meeting exports its transcript in the format picked", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/");
  const detail = await openDesignReview(page);

  await detail.getByRole("button", { name: "Export" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Markdown" }).click();

  expect((await download).suggestedFilename()).toMatch(MARKDOWN_FILE);
  await expect
    .poll(() => invokedCommandPayloads(page, "export_meeting"))
    .toEqual(['{"format":"markdown","id":4}']);
});

test("a transcript offers to play its lines only while its recording is there", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/");
  const line = "So the island stays docked at the top edge.";
  const lost = (await openDesignReview(page)).getByRole("region", {
    name: "Transcript",
  });
  await expect(page.getByText(line)).toBeVisible();
  await expect(page.getByRole("button", { name: line })).toHaveCount(0);
  await expect(lost).not.toContainText("Click a line");

  await serveRecordings(page, 6);
  await page.reload();
  await openDesignReview(page);
  await expect(page.getByRole("button", { name: line })).toBeVisible();
});

test("a meeting summary asks for a language model before writing", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/");
  const summary = (await openDesignReview(page)).getByRole("region", {
    name: "Summary",
  });

  await summary.getByRole("button", { name: "Regenerate" }).click();

  const alert = page.getByRole("alert");
  await expect(alert).toContainText(
    "in Selection › Model to summarize meetings."
  );
  await expect(
    invokedCommandPayloads(page, "save_meeting_summary")
  ).resolves.toEqual([]);
});

test("a meeting summary is rewritten by the language model and saved", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/?polish=ready");
  const detail = await openDesignReview(page);
  await expect(detail).toContainText("Ship the docked island on Monday.");

  await detail
    .getByRole("region", { name: "Summary" })
    .getByRole("button", { name: "Regenerate" })
    .click();

  await expect(detail).toContainText("Ship the docked island on Tuesday.");
  await expect
    .poll(() => invokedCommandPayloads(page, "save_meeting_summary"))
    .toEqual([
      '{"meetingId":4,"summary":"## Decisions\\n- Ship the docked island on Tuesday."}',
    ]);
});

test("a past meeting plays its recording and seeks from the timeline", async ({
  page,
}) => {
  await seedMeetings(page);
  await serveRecordings(page, 6);
  await page.goto("/");
  const recording = (await openDesignReview(page)).getByRole("region", {
    name: "Recording",
  });

  await recording.getByRole("button", { name: "Play" }).click();
  await expect(recording.getByRole("button", { name: "Pause" })).toBeVisible();
  await recording.getByRole("button", { name: "Pause" }).click();

  const position = recording.getByRole("slider", { name: "Playback position" });
  await position.focus();
  await page.keyboard.press("ArrowRight");
  await expect(position).toHaveAttribute("aria-valuetext", "0:05 of 0:06");
});

test("past meetings that fail to load say so and load again on Try again", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.addInitScript(() => {
    Reflect.set(window, "meetingsLocked", true);
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      if (
        command === "list_meetings" &&
        Reflect.get(window, "meetingsLocked")
      ) {
        throw new Error("database is locked");
      }
      return respond(command, args);
    };
  });
  await page.goto("/");
  await openSettingsPage(page, "Meetings", "Past");

  const alert = page.getByRole("alert");
  await expect(alert).toContainText("Couldn’t load your meetings");
  await expect(alert).toContainText("database is locked");
  await page.evaluate(() => Reflect.set(window, "meetingsLocked", false));
  await alert.getByRole("button", { name: "Try again" }).click();

  await expect(
    page.getByRole("button", { name: DESIGN_REVIEW_ENTRY })
  ).toBeVisible();
});
