import { z } from "zod";

export interface ErrorDialogContent {
  details?: string;
  message: string;
  title: string;
}

const UNTITLED = "Echo hit a problem";

const ErrorDialogPayloadSchema = z.union([
  z.string().transform((message) => ({ details: null, message, title: null })),
  z.object({
    details: z.string().nullish(),
    message: z.string(),
    title: z.string().nullish(),
  }),
]);

/** What Rust's show-error-dialog asks for, or a plain line when the payload isn't one. */
export const errorDialogContent = (payload: unknown): ErrorDialogContent => {
  const parsed = ErrorDialogPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    console.error("show-error-dialog sent unexpected data", parsed.error);
    return {
      message: "Echo couldn’t read the details of this problem.",
      title: UNTITLED,
    };
  }
  const { details, message, title } = parsed.data;
  return {
    ...(details ? { details } : {}),
    message,
    title: title || UNTITLED,
  };
};
