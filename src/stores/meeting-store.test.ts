import { beforeEach, describe, expect, it } from "bun:test";
import type { Meeting, MeetingSegment } from "@/lib/types";
import { mockExports } from "@/test/mock-exports";

const pastMeeting = (id: number): Meeting => ({
  id,
  start_time: 0,
  status: "complete",
  title: `Meeting ${id}`,
});

const unreadableMeetings = new Set<number>();
// Answers for list_meetings, in call order; empty lists once used up.
const listReads: Promise<Meeting[]>[] = [];

await mockExports("@tauri-apps/api/core", {
  invoke: (command: string, args?: { id?: number }) => {
    if (command === "list_meetings") {
      return listReads.shift() ?? Promise.resolve([]);
    }
    if (command === "retranscribe_meeting") {
      return Promise.resolve("processing");
    }
    if (command !== "get_meeting") {
      return Promise.resolve([]);
    }
    const id = args?.id ?? 0;
    return unreadableMeetings.has(id)
      ? Promise.reject("Meeting not found")
      : Promise.resolve(pastMeeting(id));
  },
});

// a static import would load the store before the Tauri mock exists
const { meetingsOf, pastPageView, useMeetingStore } = await import(
  "@/stores/meeting-store"
);

const segment = (meetingId: number): MeetingSegment => ({
  audio_source: "mic",
  confidence: null,
  end_ms: 1000,
  id: 1,
  meeting_id: meetingId,
  speaker_label: "Speaker 1",
  start_ms: 0,
  text: "hello",
});

const streamingFinal = (meetingId: number) => ({
  end_ms: 1000,
  meeting_id: meetingId,
  source: "mic" as const,
  start_ms: 0,
  text: "hello",
});

const store = () => useMeetingStore.getState();

const pageView = () => pastPageView(store());

const backendStartsRecording = (meetingId: number) => {
  store().applyMeetingStatus("recording");
  store().applyActiveMeeting({
    meeting_id: meetingId,
    start_time: 0,
    state: "recording",
  });
};

beforeEach(() => {
  unreadableMeetings.clear();
  listReads.length = 0;
  useMeetingStore.setState(useMeetingStore.getInitialState(), true);
});

describe("meeting store", () => {
  beforeEach(() => {
    backendStartsRecording(7);
  });

  // A retranscribe of an old meeting emits segments while another meeting records.
  it("ignores segments belonging to another meeting", () => {
    store().addLiveSegment(segment(99));
    store().applyStreamingFinal(streamingFinal(99));

    expect(store().liveSegments).toEqual([]);
    expect(store().streamingFinals).toEqual([]);
  });

  it("accepts segments of the meeting being recorded", () => {
    store().addLiveSegment(segment(7));

    expect(store().liveSegments).toHaveLength(1);
  });

  // Retranscribe and viewing a past meeting emit segments with no recording in flight.
  it("accepts segments when no meeting is being recorded", () => {
    useMeetingStore.setState({ currentMeetingId: null });

    store().addLiveSegment(segment(99));

    expect(store().liveSegments).toHaveLength(1);
  });
});

describe("meeting pages while the backend records", () => {
  it("keeps the recording live when the summary of the past meeting on screen lands", async () => {
    await store().selectMeeting(1);

    backendStartsRecording(2);
    await store().applySummaryGenerated(1);

    expect(store().activity).toBe("recording");
    expect(store().currentMeetingId).toBe(2);
    expect(pageView()).toBe("detail");
  });

  it("keeps the recording live when the past meeting on screen is deleted", async () => {
    await store().selectMeeting(1);

    backendStartsRecording(2);
    await store().deleteMeeting(1);

    expect(store().activity).toBe("recording");
    expect(pageView()).toBe("list");
  });

  it("keeps a recording that starts while the meeting that just ended is still loading", async () => {
    backendStartsRecording(1);

    const ended = store().applyMeetingStatus("complete");
    backendStartsRecording(2);
    await ended;

    expect(store().activity).toBe("recording");
    expect(store().currentMeetingId).toBe(2);
  });

  it("opens the meeting that just ended once nothing is recording", async () => {
    backendStartsRecording(1);

    await store().applyMeetingStatus("complete");

    expect(store().activity).toBe("idle");
    expect(pageView()).toBe("detail");
    expect(store().selectedMeeting?.id).toBe(1);
  });
});

describe("past meetings list", () => {
  it("keeps the backend's reason when the list fails to load", async () => {
    listReads.push(Promise.reject("database is locked"));

    await store().loadMeetings();

    expect(store().meetings).toEqual({
      detail: "database is locked",
      status: "error",
    });
    expect(meetingsOf(store())).toEqual([]);
  });

  it("is loading until the list arrives, then ready", async () => {
    expect(store().meetings.status).toBe("loading");

    await store().loadMeetings();

    expect(store().meetings.status).toBe("ready");
  });

  it("keeps the newest list when an older read lands last", async () => {
    let answerFirst: (meetings: Meeting[]) => void = () => undefined;
    listReads.push(
      new Promise((resolve) => {
        answerFirst = resolve;
      })
    );
    listReads.push(Promise.resolve([pastMeeting(2)]));

    const first = store().loadMeetings();
    await store().loadMeetings();
    answerFirst([pastMeeting(1)]);
    await first;

    expect(meetingsOf(store()).map((meeting) => meeting.id)).toEqual([2]);
  });

  it("shows a meeting being retranscribed as in progress right away", async () => {
    useMeetingStore.setState({
      meetings: { data: [pastMeeting(4)], status: "ready" },
    });

    const retranscribing = store().retranscribeMeeting(4);

    expect(meetingsOf(store())[0]?.status).toBe("processing");
    expect(store().currentMeetingId).toBe(4);
    await retranscribing;
  });
});

describe("opening a past meeting", () => {
  it("shows the meeting once it has loaded", async () => {
    await store().selectMeeting(1);

    expect(pageView()).toBe("detail");
    expect(store().selectedMeeting?.title).toBe("Meeting 1");
  });

  it("stays on the list when the user goes back before the meeting has loaded", async () => {
    const opening = store().selectMeeting(1);
    store().unselectMeeting();
    await opening;

    expect(pageView()).toBe("list");
  });

  it("returns to the list when the meeting on screen is deleted", async () => {
    await store().selectMeeting(1);

    await store().deleteMeeting(1);

    expect(pageView()).toBe("list");
  });

  it("stays on the list when the summary of a meeting that failed to open lands", async () => {
    unreadableMeetings.add(3);
    const opening = store().selectMeeting(3);
    await expect(opening).rejects.toBe("Meeting not found");
    unreadableMeetings.clear();

    await store().applySummaryGenerated(3);

    expect(pageView()).toBe("list");
  });

  it("stays on the list when the summary of a meeting the user left lands", async () => {
    await store().selectMeeting(1);
    store().unselectMeeting();

    await store().applySummaryGenerated(1);

    expect(pageView()).toBe("list");
  });
});
