import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect,
  useEffectEvent,
} from "react";
import { z } from "zod";

const CHECK_INTERVAL_MS = 500;
const TRANSIENT_FAILURE_LIMIT = 2;
export const VERIFYING_CHECK_LIMIT = 60;
const PermissionResultSchema = z.boolean();
export type PermissionState =
  | "check_error"
  | "checking"
  | "denied"
  | "granted"
  | "request_error"
  | "requesting"
  | "verifying";
export type PermissionId = "accessibility" | "microphone";
export interface PermissionCheckTracker {
  checksSinceRequest: number;
  failureCount: number;
  requestId: number;
}
export interface MacosPermission {
  check: () => Promise<boolean>;
  copy: Record<
    Exclude<PermissionState, "granted">,
    {
      button: string;
      description: string;
      title: string;
    }
  >;
  id: PermissionId;
  label: string;
  request: () => Promise<unknown>;
}
export interface PermissionSession {
  permission: MacosPermission;
  setState: Dispatch<SetStateAction<PermissionState>>;
  tracker: RefObject<PermissionCheckTracker>;
}
export const nextCheckedState = (
  current: PermissionState,
  granted: boolean,
  checksSinceRequest: number
): PermissionState => {
  if (granted) {
    return "granted";
  }
  if (current === "requesting") {
    return current;
  }
  const isAwaitingGrant =
    current === "verifying" && checksSinceRequest < VERIFYING_CHECK_LIMIT;
  return isAwaitingGrant ? "verifying" : "denied";
};
const checkPermission = async ({
  permission,
  setState,
  tracker: trackerRef,
}: PermissionSession) => {
  const tracker = trackerRef.current;
  tracker.requestId += 1;
  const requestId = tracker.requestId;
  try {
    const result = PermissionResultSchema.safeParse(await permission.check());
    if (!result.success) {
      throw new Error(`Invalid ${permission.label} permission response`);
    }
    if (requestId !== tracker.requestId) {
      return;
    }
    tracker.failureCount = 0;
    tracker.checksSinceRequest += 1;
    const { checksSinceRequest } = tracker;
    setState((current) =>
      nextCheckedState(current, result.data, checksSinceRequest)
    );
  } catch {
    if (requestId !== tracker.requestId) {
      return;
    }
    tracker.failureCount += 1;
    setState((current) => {
      if (current === "granted" || current === "requesting") {
        return current;
      }
      if (
        current === "verifying" &&
        tracker.failureCount <= TRANSIENT_FAILURE_LIMIT
      ) {
        return current;
      }
      return "check_error";
    });
  }
};
/** Rechecks on mount, focus and visibility, and every 500ms while waiting for a grant. */
export const usePermissionRefresh = (
  session: PermissionSession,
  state: PermissionState
) => {
  const refresh = useEffectEvent(() => {
    checkPermission(session);
  });
  useEffect(() => {
    const handleFocus = () => refresh();
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };
    refresh();
    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);
  useEffect(() => {
    if (state !== "verifying") {
      return;
    }
    const interval = window.setInterval(() => refresh(), CHECK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [state]);
};
export const requestPermission = async (session: PermissionSession) => {
  const { permission, setState, tracker } = session;
  setState("requesting");
  tracker.current.checksSinceRequest = 0;
  tracker.current.failureCount = 0;
  try {
    await permission.request();
    setState((current) => (current === "granted" ? current : "verifying"));
    await checkPermission(session);
  } catch {
    setState((current) => (current === "granted" ? current : "request_error"));
  }
};
export const runPermissionAction = async (
  session: PermissionSession,
  state: PermissionState
) => {
  if (state === "check_error" || state === "verifying") {
    // an explicit check is final: no grant means denied, not more waiting
    session.tracker.current.checksSinceRequest = VERIFYING_CHECK_LIMIT;
    await checkPermission(session);
    return;
  }
  if (state === "denied" || state === "request_error") {
    await requestPermission(session);
  }
};

/** Waiting on the person to grant access; failed checks and requests are errors, not this. */
export const needsGrant = (state: PermissionState) =>
  state === "denied" || state === "requesting" || state === "verifying";
