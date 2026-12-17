import { expect, test } from "bun:test";
import { formatMegabytes } from "@/components/product/unit-dots";
import { defaultMegabytes, modelJobs, modelSize } from "@/data/models";

test("default download adds the default model of every job", () => {
  const perJob = modelJobs.map((job) => defaultMegabytes(job));
  expect(perJob).toEqual([574, 2497, 3301]);
  const total = perJob.reduce((sum, megabytes) => sum + megabytes, 0);
  expect(formatMegabytes(total)).toBe("6.4 GB");
});

test("model sizes are looked up by id", () => {
  expect(modelSize("voxtral-realtime")).toBe(2831);
  expect(modelSize("missing")).toBeNull();
});

test("sizes under a gigabyte stay in megabytes", () => {
  expect(formatMegabytes(574)).toBe("574 MB");
  expect(formatMegabytes(1080)).toBe("1.1 GB");
});
