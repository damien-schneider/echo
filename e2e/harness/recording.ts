import type { Page } from "@playwright/test";

const SAMPLE_RATE = 8000;
const RANGE_START = /bytes=(\d+)-/;

// A tone that swells and fades, so the waveform has speech-like bars to draw.
const toneWav = (seconds: number) => {
  const samples = Math.round(seconds * SAMPLE_RATE);
  const wav = Buffer.alloc(44 + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + samples * 2, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SAMPLE_RATE, 24);
  wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(samples * 2, 40);
  for (let index = 0; index < samples; index += 1) {
    const swell = Math.abs(Math.sin((Math.PI * index) / SAMPLE_RATE));
    const tone = Math.sin((2 * Math.PI * 220 * index) / SAMPLE_RATE);
    wav.writeInt16LE(Math.round(tone * swell * 20_000), 44 + index * 2);
  }
  return wav;
};

// Dictations and meetings alike play from /recordings/, which this page serves.
export const serveRecordings = async (page: Page, seconds: number) => {
  const wav = toneWav(seconds);
  // Chromium only seeks media whose server answers byte ranges.
  await page.route("**/recordings/*.wav", (route) => {
    const [, from = "0"] =
      RANGE_START.exec(route.request().headers().range ?? "") ?? [];
    const start = Number(from);
    return route.fulfill({
      body: wav.subarray(start),
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${start}-${wav.length - 1}/${wav.length}`,
        "Content-Type": "audio/wav",
      },
      status: 206,
    });
  });
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    const argument = (args: unknown, key: string) =>
      typeof args === "object" && args !== null && key in args
        ? String(Reflect.get(args, key))
        : null;
    state.respond = (command, args) => {
      const fileName = argument(args, "fileName");
      if (command === "get_audio_file_path" && fileName) {
        return `/recordings/${fileName}`;
      }
      const meetingId = argument(args, "meetingId");
      if (command === "get_meeting_audio_path" && meetingId) {
        return `/recordings/meeting-${meetingId}.wav`;
      }
      return respond(command, args);
    };
  });
};
