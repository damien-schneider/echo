import { type InvokeArgs, invoke } from "@tauri-apps/api/core";
import type { z } from "zod";
import { errorDetail } from "@/lib/utils";

/** Anything read from the backend: loading, failed (with the backend's reason), or ready. */
export type Load<T> =
  | { status: "loading" }
  | { detail?: string; status: "error" }
  | { data: T; status: "ready" };

export const LOADING = { status: "loading" } as const;

export const loaded = <T>(data: T): Load<T> => ({ data, status: "ready" });

export const loadFailed = (error: unknown): Load<never> => {
  const detail = errorDetail(error);
  return detail === undefined
    ? { status: "error" }
    : { detail, status: "error" };
};

/** Runs a read; a failure comes back as an error load instead of a throw. */
export const settle = async <T>(read: () => Promise<T>): Promise<Load<T>> => {
  try {
    return loaded(await read());
  } catch (error) {
    return loadFailed(error);
  }
};

export const dataOr = <T, F>(load: Load<T>, fallback: F): T | F =>
  load.status === "ready" ? load.data : fallback;

/** A command's payload in the shape the app expects; a short reason when it isn't. */
export const parseInvoked = <T>(
  command: string,
  schema: z.ZodType<T>,
  payload: unknown
): T => {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new Error(`${command} returned unexpected data`);
  }
  return parsed.data;
};

/** Invokes a command and checks its payload against `schema`. */
export const readCommand = async <T>(
  command: string,
  schema: z.ZodType<T>,
  args?: InvokeArgs
): Promise<T> =>
  parseInvoked(command, schema, await invoke<unknown>(command, args));
