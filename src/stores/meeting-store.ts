import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import { create } from "zustand";
import { latestOnly } from "@/lib/async/latest-only";
import {
  dataOr,
  LOADING,
  type Load,
  readCommand,
  settle,
} from "@/lib/async/load-state";
import { generateMeetingSummary } from "@/lib/llm/meeting-summary";
import {
  type ActiveMeeting,
  type ExportFormat,
  type Meeting,
  type MeetingBatchProgress,
  MeetingSchema,
  type MeetingSegment,
  MeetingSegmentSchema,
  type MeetingStatus,
  MeetingStatusSchema,
  type StreamingFinal,
  type StreamingInterim,
  type StreamingSource,
} from "@/lib/types";

export interface InterimSegmentState {
  committedText: string;
  segmentStartMs: number;
  source: StreamingSource;
  tentativeText: string;
}

export type MeetingActivity = "idle" | "recording" | "processing";

interface MeetingStore {
  // What the backend is doing, as it last pushed it; nothing on the page decides this.
  activity: MeetingActivity;
  addLiveSegment: (segment: MeetingSegment) => void;
  applyActiveMeeting: (active: ActiveMeeting) => void;
  applyBatchProgress: (event: MeetingBatchProgress) => void;
  applyMeetingStatus: (status: MeetingStatus) => Promise<void>;
  applyStreamingFinal: (event: StreamingFinal) => void;
  applyStreamingInterim: (event: StreamingInterim) => void;
  applySummaryGenerated: (meetingId: number) => Promise<void>;
  batchProgress: Record<string, MeetingBatchProgress | null>;
  currentMeetingId: number | null;
  deleteMeeting: (id: number) => Promise<void>;
  elapsedMs: number;
  exportMeeting: (id: number, format: ExportFormat) => Promise<string>;
  generateSummary: (id: number) => Promise<void>;
  interimSegments: Record<StreamingSource, InterimSegmentState | null>;
  liveSegments: MeetingSegment[];
  loadMeetings: () => Promise<void>;
  meetings: Load<Meeting[]>;
  renameSpeaker: (
    meetingId: number,
    oldLabel: string,
    newLabel: string
  ) => Promise<void>;
  retranscribeMeeting: (id: number) => Promise<MeetingStatus>;
  selectedMeeting: Meeting | null;
  selectedMeetingId: number | null;
  selectedSegments: MeetingSegment[];
  selectMeeting: (id: number) => Promise<void>;
  setElapsedMs: (ms: number) => void;
  startMeeting: (title?: string) => Promise<number>;
  stopMeeting: () => Promise<void>;
  // Streaming finals emitted during recording; liveSegments come from post-meeting batch.
  streamingFinals: MeetingSegment[];
  unselectMeeting: () => void;
}

const isForeignMeeting = (
  state: { currentMeetingId: number | null },
  meetingId: number
) => state.currentMeetingId !== null && state.currentMeetingId !== meetingId;

const emptyInterimSegments = (): Record<
  StreamingSource,
  InterimSegmentState | null
> => ({
  mic: null,
  system: null,
});

// Open live lines are never finalized after capture stops; finished ones wait for batch rows.
const processingMeeting = (): Partial<MeetingStore> => ({
  activity: "processing",
  interimSegments: emptyInterimSegments(),
});

const idleMeeting = (): Partial<MeetingStore> => ({
  activity: "idle",
  batchProgress: {},
  currentMeetingId: null,
  elapsedMs: 0,
  interimSegments: emptyInterimSegments(),
  liveSegments: [],
  streamingFinals: [],
});

const readMeeting = async (id: number) =>
  MeetingSchema.parse(await invoke<unknown>("get_meeting", { id }));

const readSegments = async (meetingId: number) =>
  MeetingSegmentSchema.array().parse(
    await invoke<unknown>("get_meeting_segments", { meetingId })
  );

// Status changes, summaries and deletes all reload the list: only the newest read lands.
const readMeetings = latestOnly(() =>
  settle(() => readCommand("list_meetings", MeetingSchema.array()))
);

// The live page reads the recording's title and start from the list; a failed load shows on Past.
export const refreshMeetings = () => {
  useMeetingStore.getState().loadMeetings();
};

const NO_MEETINGS: Meeting[] = [];

/** The meetings once listed; none while loading or after a failed load. */
export const meetingsOf = (state: Pick<MeetingStore, "meetings">) =>
  dataOr(state.meetings, NO_MEETINGS);

/** Shows the list loading again, then reads it: Try again after a failed load. */
export const retryMeetings = () => {
  useMeetingStore.setState({ meetings: LOADING });
  refreshMeetings();
};

export const useMeetingStore = create<MeetingStore>((set, get) => ({
  activity: "idle",

  addLiveSegment: (segment) => {
    set((state) =>
      isForeignMeeting(state, segment.meeting_id)
        ? {}
        : { liveSegments: [...state.liveSegments, segment] }
    );
  },

  applyActiveMeeting: (active) => {
    set(
      active.state === "recording"
        ? {
            activity: "recording",
            currentMeetingId: active.meeting_id,
            elapsedMs: Math.max(0, Date.now() - active.start_time * 1000),
          }
        : processingMeeting()
    );
    refreshMeetings();
  },

  applyBatchProgress: (event) => {
    set((state) => ({
      batchProgress: {
        ...state.batchProgress,
        [event.source]: event,
      },
    }));
  },

  applyMeetingStatus: async (status) => {
    if (status === "recording") {
      set({ activity: "recording" });
      return;
    }
    if (status === "processing") {
      set(processingMeeting());
      refreshMeetings();
      return;
    }
    const finishedMeetingId = get().currentMeetingId;
    set(idleMeeting());
    await get().loadMeetings();
    if (finishedMeetingId !== null) {
      await get().selectMeeting(finishedMeetingId);
    }
  },

  applyStreamingFinal: (event) => {
    set((state) => {
      if (isForeignMeeting(state, event.meeting_id)) {
        return {};
      }
      return {
        interimSegments: {
          ...state.interimSegments,
          [event.source]: null,
        },
        // id=0 marks not-yet-persisted; post-meeting batch creates canonical row.
        streamingFinals: [
          ...state.streamingFinals,
          {
            audio_source: event.source,
            confidence: null,
            end_ms: event.end_ms,
            id: 0,
            meeting_id: event.meeting_id,
            speaker_label: event.source === "system" ? "Guest" : "Speaker",
            start_ms: event.start_ms,
            text: event.text,
          },
        ],
      };
    });
  },

  applyStreamingInterim: (event) => {
    set((state) =>
      isForeignMeeting(state, event.meeting_id)
        ? {}
        : {
            interimSegments: {
              ...state.interimSegments,
              [event.source]: {
                committedText: event.committed_text,
                segmentStartMs: event.segment_start_ms,
                source: event.source,
                tentativeText: event.tentative_text,
              },
            },
          }
    );
  },

  applySummaryGenerated: async (meetingId) => {
    const state = get();
    await Promise.all([
      state.selectedMeetingId === meetingId && state.selectMeeting(meetingId),
      state.loadMeetings(),
    ]);
  },
  batchProgress: {},
  currentMeetingId: null,

  deleteMeeting: async (id) => {
    await invoke("delete_meeting", { id });
    const state = get();
    if (state.selectedMeetingId === id) {
      state.unselectMeeting();
    }
    await state.loadMeetings();
  },
  elapsedMs: 0,

  exportMeeting: async (id, format) => {
    return z
      .string()
      .parse(await invoke<unknown>("export_meeting", { format, id }));
  },

  generateSummary: async (id) => {
    const transcript = z.string().parse(
      await invoke<unknown>("get_meeting_transcript_for_summary", {
        meetingId: id,
      })
    );
    const summary = await generateMeetingSummary(transcript);
    await invoke("save_meeting_summary", { meetingId: id, summary });
    const meeting = await readMeeting(id);
    if (get().selectedMeetingId === id) {
      set({ selectedMeeting: meeting });
    }
  },
  interimSegments: emptyInterimSegments(),
  liveSegments: [],

  loadMeetings: async () => {
    const read = await readMeetings();
    if (read.current) {
      set({ meetings: read.value });
    }
  },
  meetings: LOADING,

  renameSpeaker: async (meetingId, oldLabel, newLabel) => {
    await invoke("rename_meeting_speaker", {
      meetingId,
      newLabel,
      oldLabel,
    });
    const segments = await readSegments(meetingId);
    if (get().selectedMeetingId === meetingId) {
      set({ selectedSegments: segments });
    }
  },

  retranscribeMeeting: async (id) => {
    set((state) => ({
      batchProgress: {},
      currentMeetingId: id,
      interimSegments: emptyInterimSegments(),
      liveSegments: [],
      meetings:
        state.meetings.status === "ready"
          ? {
              data: state.meetings.data.map((meeting) =>
                meeting.id === id
                  ? { ...meeting, status: "processing" as const }
                  : meeting
              ),
              status: "ready",
            }
          : state.meetings,
      streamingFinals: [],
    }));
    try {
      return MeetingStatusSchema.parse(
        await invoke<unknown>("retranscribe_meeting", { meetingId: id })
      );
    } catch (error) {
      set({ currentMeetingId: null });
      throw error;
    }
  },
  selectedMeeting: null,
  selectedMeetingId: null,
  selectedSegments: [],

  selectMeeting: async (id) => {
    set({ selectedMeetingId: id });
    try {
      const [meeting, segments] = await Promise.all([
        readMeeting(id),
        readSegments(id),
      ]);
      if (get().selectedMeetingId === id) {
        set({ selectedMeeting: meeting, selectedSegments: segments });
      }
    } catch (error) {
      const state = get();
      if (state.selectedMeetingId === id && state.selectedMeeting?.id !== id) {
        state.unselectMeeting();
      }
      throw error;
    }
  },
  setElapsedMs: (ms) => set({ elapsedMs: ms }),

  startMeeting: async (title) => {
    const id = z
      .number()
      .parse(await invoke<unknown>("start_meeting", { title: title ?? null }));
    set({
      batchProgress: {},
      currentMeetingId: id,
      elapsedMs: 0,
      interimSegments: emptyInterimSegments(),
      liveSegments: [],
      streamingFinals: [],
    });
    refreshMeetings();
    return id;
  },

  // stop_meeting returns on capture stop; batch transcription completes via meeting-status-changed("complete").
  stopMeeting: async () => {
    await invoke("stop_meeting");
  },
  streamingFinals: [],

  unselectMeeting: () => {
    set({
      selectedMeeting: null,
      selectedMeetingId: null,
      selectedSegments: [],
    });
  },
}));

export type PastPageView = "detail" | "list";

/** A past meeting shows once it has loaded; until then the list stays. */
export const pastPageView = (
  state: Pick<MeetingStore, "selectedMeeting" | "selectedMeetingId">
): PastPageView =>
  state.selectedMeetingId !== null &&
  state.selectedMeeting?.id === state.selectedMeetingId
    ? "detail"
    : "list";
