import { toast } from "sonner";
import { errorDetail } from "@/lib/async/error-detail";
import { couldnt } from "@/lib/copy";

/** "Couldn’t <action>. Try again." as a toast, with the backend's reason muted under it. */
export const reportFailure = (action: string, error: unknown) => {
  const title = couldnt(action);
  toast.error(title, { description: errorDetail(error, title) });
};

/** Runs a fire-and-forget action; a failure is reported and comes back as false. */
export const tellOnFailure = async (
  run: () => Promise<unknown>,
  action: string
): Promise<boolean> => {
  try {
    await run();
    return true;
  } catch (error) {
    reportFailure(action, error);
    return false;
  }
};
