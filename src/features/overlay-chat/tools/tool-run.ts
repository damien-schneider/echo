import { z } from "zod";

/// `findings` is what the model reads to answer; without any, the run speaks for itself.
export const ToolRunSchema = z.object({
  findings: z.string().nullable(),
  message: z.string(),
  succeeded: z.boolean(),
});

export type ToolRun = z.infer<typeof ToolRunSchema>;
