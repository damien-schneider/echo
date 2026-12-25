import type { InvokeArgs } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import type { z } from "zod";
import { latestOnly } from "@/lib/async/latest-only";
import {
  LOADING,
  type Load,
  readCommand,
  settle,
} from "@/lib/async/load-state";

interface InvokeRequest<T> {
  args?: InvokeArgs;
  command: string;
  key: string;
  // rides with the request, so an inline `z.boolean()` doesn't re-read every render
  schema: z.ZodType<T>;
}

const requestFor = <T>(
  command: string,
  schema: z.ZodType<T>,
  args?: InvokeArgs
): InvokeRequest<T> => ({
  args,
  command,
  key: `${command}:${JSON.stringify(args ?? null)}`,
  schema,
});

/** Reads a command once per command + args, validated by `schema`; `reload` reads it again and keeps the old answer until then. */
export const useInvokeOnce = <T>(
  command: string,
  schema: z.ZodType<T>,
  args?: InvokeArgs
) => {
  const wanted = requestFor(command, schema, args);
  const [request, setRequest] = useState(wanted);
  if (request.key !== wanted.key) {
    setRequest(wanted);
  }
  const [found, setFound] = useState<{ key: string; load: Load<T> }>();
  const [read] = useState(() =>
    latestOnly((next: InvokeRequest<T>) =>
      settle(() => readCommand(next.command, next.schema, next.args))
    )
  );
  useEffect(() => {
    read(request).then((result) => {
      if (result.current) {
        setFound({ key: request.key, load: result.value });
      }
    });
  }, [read, request]);
  const load: Load<T> = found?.key === wanted.key ? found.load : LOADING;
  return { load, reload: () => setRequest({ ...request }) };
};
