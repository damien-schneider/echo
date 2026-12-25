import { expect, test } from "bun:test";
import {
  defaultMegabytes,
  dictationDefaultMegabytes,
  findModel,
  formatMegabytes,
  modelJobs,
  totalDefaultMegabytes,
} from "@/data/models";

test("default download adds the default model of every job", () => {
  expect(modelJobs.map((job) => defaultMegabytes(job))).toEqual([
    574, 2497, 470,
  ]);
  expect(totalDefaultMegabytes).toBe(3541);
  expect(formatMegabytes(totalDefaultMegabytes)).toBe("3.5 GB");
  expect(dictationDefaultMegabytes).toBe(574);
});

test("Voxtral is an upgrade, not a default", () => {
  expect(findModel("voxtral-realtime")?.isDefault).toBe(false);
  expect(findModel("sortformer")?.isDefault).toBe(true);
});

test("models are looked up by id", () => {
  expect(findModel("voxtral-realtime")?.megabytes).toBe(2831);
  expect(findModel("whisper-medium")?.name).toBe("Medium");
});

test("sizes under a gigabyte stay in megabytes", () => {
  expect(formatMegabytes(574)).toBe("574 MB");
  expect(formatMegabytes(1080)).toBe("1.1 GB");
});
