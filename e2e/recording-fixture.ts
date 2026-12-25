import type { Page } from "@playwright/test";

const SAMPLE_RATE = 8000;
const HEADER_BYTES = 44;
const BYTE_RANGE = /bytes=(\d+)-(\d*)/;
const SYLLABLES_PER_SECOND = 4;

/** Speech-like loudness: syllables that swell, with a breath every few words. */
const loudnessAt = (seconds: number) => {
  const breath = Math.sin(seconds * 1.7) > -0.6 ? 1 : 0.02;
  const syllable = Math.abs(Math.sin(seconds * Math.PI * SYLLABLES_PER_SECOND));
  const phrase = 0.55 + 0.45 * Math.sin(seconds * 2.3 + 1);
  return breath * syllable * phrase;
};

/** Mono 16-bit WAV the browser can both play and decode. */
const speechWav = (seconds: number) => {
  const samples = seconds * SAMPLE_RATE;
  const wav = Buffer.alloc(HEADER_BYTES + samples * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(HEADER_BYTES - 8 + samples * 2, 4);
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
  for (let index = 0; index < samples; index++) {
    const time = index / SAMPLE_RATE;
    const tone = Math.sin(time * Math.PI * 2 * 180) * loudnessAt(time);
    wav.writeInt16LE(Math.round(tone * 20_000), HEADER_BYTES + index * 2);
  }
  return wav;
};

/** Makes every recording file resolve to a playable one of this length. */
export const serveRecordings = async (page: Page, seconds: number) => {
  const wav = speechWav(seconds);
  // Chrome only seeks in audio served by byte ranges.
  await page.route("**/test-recording/**", (route) => {
    const range = BYTE_RANGE.exec(route.request().headers().range ?? "");
    if (!range) {
      return route.fulfill({ body: wav, contentType: "audio/wav" });
    }
    const start = Number(range[1]);
    const end = range[2] ? Number(range[2]) : wav.length - 1;
    return route.fulfill({
      body: wav.subarray(start, end + 1),
      contentType: "audio/wav",
      headers: {
        "Accept-Ranges": "bytes",
        "Content-Range": `bytes ${start}-${end}/${wav.length}`,
      },
      status: 206,
    });
  });
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_audio_file_path = "echo.wav";
    Object.assign(Reflect.get(window, "__TAURI_INTERNALS__"), {
      convertFileSrc: (path: string) => `/test-recording/${path}`,
    });
  });
};
