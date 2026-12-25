import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { toast } from "sonner";
import type { PlaybackSource } from "@/features/playback/playback-store";
import { mockExports } from "@/test/mock-exports";

let keptAudio: string | null = "/recordings/meeting-4.wav";

await mockExports("@tauri-apps/api/core", {
  convertFileSrc: (path: string) => `asset://localhost${path}`,
  invoke: (command: string) =>
    Promise.resolve(command === "get_meeting_audio_path" ? keptAudio : null),
});

// a static import would load the stores before the Tauri mock exists
const { openMeeting } = await import("@/features/meetings/shared/open-meeting");
const { useNavigationStore } = await import(
  "@/features/navigation/navigation-store"
);
const { usePlaybackStore } = await import("@/features/playback/playback-store");
const { useMeetingStore } = await import("@/stores/meeting-store");

const realPlayFrom = usePlaybackStore.getState().playFrom;
const realSelectMeeting = useMeetingStore.getState().selectMeeting;
let selected: number[] = [];
let played: { at: number; source: PlaybackSource }[] = [];
let errors: string[] = [];

beforeEach(() => {
  keptAudio = "/recordings/meeting-4.wav";
  selected = [];
  played = [];
  errors = [];
  useMeetingStore.setState({
    selectMeeting: (id) => {
      selected.push(id);
      return Promise.resolve();
    },
  });
  usePlaybackStore.setState({
    playFrom: (source, at) => {
      played.push({ at, source });
      return Promise.resolve();
    },
  });
  spyOn(toast, "error").mockImplementation((title) => {
    errors.push(String(title));
    return 0;
  });
});

afterEach(() => {
  useMeetingStore.setState({ selectMeeting: realSelectMeeting });
  usePlaybackStore.setState({ playFrom: realPlayFrom });
});

const settled = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("opening a meeting", () => {
  it("shows it on Meetings › Past without playing it", async () => {
    openMeeting(4);
    await settled();
    const { pages, tab } = useNavigationStore.getState();
    expect(tab).toBe("meetings");
    expect(pages.meetings).toBe("past");
    expect(selected).toEqual([4]);
    expect(played).toEqual([]);
  });

  it("plays its recording from the start when asked", async () => {
    openMeeting(4, { play: true });
    await settled();
    expect(played).toEqual([
      {
        at: 0,
        source: {
          id: "meeting:4",
          src: "asset://localhost/recordings/meeting-4.wav",
        },
      },
    ]);
  });

  it("says so when the recording was not kept", async () => {
    keptAudio = null;
    openMeeting(4, { play: true });
    await settled();
    expect(played).toEqual([]);
    expect(errors).toEqual(["This meeting’s audio wasn’t kept."]);
  });
});
