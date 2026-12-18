import type { SetStateAction } from "react";
import { create } from "zustand";
import {
  type MacosPermission,
  type PermissionCheckTracker,
  type PermissionId,
  type PermissionSession,
  type PermissionState,
  requestPermission,
  runPermissionAction,
  usePermissionRefresh,
} from "@/features/permissions/lifecycle/permission-lifecycle";

interface PermissionsStore {
  states: Record<PermissionId, PermissionState>;
  update: (id: PermissionId, next: SetStateAction<PermissionState>) => void;
}

export const usePermissionsStore = create<PermissionsStore>()((set) => ({
  states: { accessibility: "checking", microphone: "checking" },
  update: (id, next) =>
    set((store) => ({
      states: {
        ...store.states,
        [id]: typeof next === "function" ? next(store.states[id]) : next,
      },
    })),
}));

const newTracker = (): { current: PermissionCheckTracker } => ({
  current: { checksSinceRequest: 0, failureCount: 0, requestId: 0 },
});

const trackers: Record<PermissionId, { current: PermissionCheckTracker }> = {
  accessibility: newTracker(),
  microphone: newTracker(),
};

const sessionFor = (permission: MacosPermission): PermissionSession => ({
  permission,
  setState: (next) =>
    usePermissionsStore.getState().update(permission.id, next),
  tracker: trackers[permission.id],
});

/** Keeps one permission's state fresh; mount once (the shell banners do). */
export const usePermissionWatch = (permission: MacosPermission) => {
  const state = usePermissionsStore((store) => store.states[permission.id]);
  usePermissionRefresh(sessionFor(permission), state);
};

/** A permission's state; `act` is the banner's next step, `request` always asks the system. */
export const usePermission = (permission: MacosPermission) => {
  const state = usePermissionsStore((store) => store.states[permission.id]);
  const act = () => runPermissionAction(sessionFor(permission), state);
  const request = () => requestPermission(sessionFor(permission));
  return { act, request, state };
};
