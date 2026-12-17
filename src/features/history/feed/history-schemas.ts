import { z } from "zod";

export const HistoryEntrySchema = z.object({
  file_name: z.string(),
  id: z.number(),
  post_process_prompt: z.string().nullish(),
  post_processed_text: z.string().nullish(),
  saved: z.boolean(),
  timestamp: z.number(),
  title: z.string(),
  transcription_text: z.string(),
});

export const HistoryEntriesSchema = z.array(HistoryEntrySchema);

export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

export const InputEntrySchema = z.object({
  app_bundle_id: z.string().nullish(),
  app_name: z.string(),
  content: z.string(),
  duration_ms: z.number(),
  id: z.number(),
  timestamp: z.number(),
  window_title: z.string().nullish(),
});

export const InputEntriesSchema = z.array(InputEntrySchema);

export type InputEntry = z.infer<typeof InputEntrySchema>;
