export const setupEventCommands = () => {
  const state = window.__ECHO_TEST_STATE__;
  state.registerEvent = (args) => {
    if (!(typeof args === "object" && args !== null)) {
      return 0;
    }
    if (!("event" in args && "handler" in args)) {
      return 0;
    }
    if (typeof args.event !== "string" || typeof args.handler !== "number") {
      return 0;
    }
    if (
      new URLSearchParams(window.location.search).get("rejectEvent") ===
      args.event
    ) {
      throw new Error(`Rejected listener ${args.event}`);
    }
    const callback = state.callbacks.get(args.handler);
    if (!callback) {
      return 0;
    }
    const eventId = state.nextEventId;
    state.nextEventId += 1;
    const listeners = state.eventListeners.get(args.event) ?? new Map();
    listeners.set(eventId, callback);
    state.eventListeners.set(args.event, listeners);
    return eventId;
  };
  state.unregisterEvent = (args) => {
    if (!(typeof args === "object" && args !== null)) {
      return null;
    }
    if (!("event" in args && "eventId" in args)) {
      return null;
    }
    if (typeof args.event !== "string" || typeof args.eventId !== "number") {
      return null;
    }
    const listeners = state.eventListeners.get(args.event);
    listeners?.delete(args.eventId);
    if (listeners?.size === 0) {
      state.eventListeners.delete(args.event);
    }
    return null;
  };
};

export const setupTauriInternals = () => {
  const state = window.__ECHO_TEST_STATE__;
  Object.defineProperty(window, "__TAURI_INTERNALS__", {
    value: {
      callbacks: state.callbacks,
      // recordings load from the dev server, where specs route them
      convertFileSrc: (path: string) => path,
      invoke: (command: string, args?: unknown) =>
        Promise.resolve(state.respond(command, args)),
      metadata: {
        currentWebview: { label: "recording_overlay" },
        currentWindow: { label: "recording_overlay" },
      },
      transformCallback: (callback?: (payload: unknown) => void) => {
        const id = state.nextCallbackId;
        state.nextCallbackId += 1;
        if (callback) {
          state.callbacks.set(id, callback);
        }
        return id;
      },
      unregisterCallback: (id: number) => state.callbacks.delete(id),
    },
    writable: false,
  });
};

export const setupTauriPlugins = () => {
  Object.defineProperty(window, "__TAURI_EVENT_PLUGIN_INTERNALS__", {
    value: { unregisterListener: () => undefined },
    writable: false,
  });
  Object.defineProperty(window, "__TAURI_OS_PLUGIN_INTERNALS__", {
    value: {
      arch: "aarch64",
      eol: "\n",
      exe_extension: "",
      family: "unix",
      os_type: "macos",
      platform: "macos",
      version: "14.0.0",
    },
    writable: false,
  });
};
