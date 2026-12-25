import type {
  AccessibilityTestApi,
  CoreTestApi,
  IslandTestApi,
} from "@e2e/harness/test-state";

const coreTestApi = (): CoreTestApi => {
  const state = window.__ECHO_TEST_STATE__;
  return {
    commands: state.commands,
    emit: (event, payload) => {
      if (event === "overlay-chat-context") {
        state.chatContextResponse = payload;
      }
      for (const callback of state.eventListeners.get(event)?.values() ?? []) {
        callback({ event, id: 0, payload });
      }
    },
    invocations: state.invocations,
    listenerCount: (event) => state.eventListeners.get(event)?.size ?? 0,
  };
};

const accessibilityTestApi = (): AccessibilityTestApi => {
  const state = window.__ECHO_TEST_STATE__;
  return {
    deferNextAccessibilityChecks: (count) => {
      state.accessibilityChecksToDefer = count;
    },
    failNextAccessibilityChecks: (count) => {
      state.accessibilityCheckFailuresRemaining = count;
    },
    pendingAccessibilityCheckCount: () =>
      state.accessibilityCheckResolvers.length,
    resolveAccessibilityCheck: (index, granted) => {
      const [resolve] = state.accessibilityCheckResolvers.splice(index, 1);
      resolve?.(granted);
    },
    setAccessibilityPermission: (granted) => {
      state.accessibilityPermission = granted;
    },
  };
};

const islandTestApi = (): IslandTestApi => {
  const state = window.__ECHO_TEST_STATE__;
  return {
    deferNextOverlayModePreflights: (count) => {
      state.overlayModePreflightsToDefer = count;
    },
    holdChatReply: () => {
      state.holdsChatReply = true;
    },
    pendingOverlayModePreflightCount: () =>
      state.overlayModePreflightResolvers.length,
    releaseChatReply: () => {
      state.holdsChatReply = false;
      for (const resolve of state.chatReplyResolvers.splice(0)) {
        resolve();
      }
    },
    resolveOverlayModePreflight: (index) => {
      const [resolve] = state.overlayModePreflightResolvers.splice(index, 1);
      resolve?.();
    },
    setOverlayAnchor: (anchor) => {
      state.overlayAnchor = anchor;
      state.emitOverlaySurface(state.overlayMode);
    },
    setOverlayNotch: (notch) => {
      state.overlayNotch = notch;
      state.emitOverlaySurface(state.overlayMode);
    },
    setPolishStatus: (nextStatus) => {
      state.polishStatus = nextStatus;
    },
  };
};

// Each part runs from its source text in the page, so the setup is assembled as text too.
export const setupEchoTestApi = {
  toString: () =>
    `() => { window.__ECHO_TEST__ = { ...(${coreTestApi.toString()})(), ...(${accessibilityTestApi.toString()})(), ...(${islandTestApi.toString()})() }; }`,
};
