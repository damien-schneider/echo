import { INVOKE_DEFAULTS } from "@e2e/harness/invoke-defaults";

interface EchoInvocation {
  args: unknown;
  command: string;
}

export interface OverlayNotchGeometry {
  centerOffset: number;
  topInset: number;
  width: number;
}

export interface CoreTestApi {
  commands: string[];
  emit: (event: string, payload: unknown) => void;
  invocations: EchoInvocation[];
  listenerCount: (event: string) => number;
}

export interface AccessibilityTestApi {
  deferNextAccessibilityChecks: (count: number) => void;
  failNextAccessibilityChecks: (count: number) => void;
  pendingAccessibilityCheckCount: () => number;
  resolveAccessibilityCheck: (index: number, granted: boolean) => void;
  setAccessibilityPermission: (granted: boolean) => void;
}

export interface IslandTestApi {
  deferNextOverlayModePreflights: (count: number) => void;
  holdChatReply: () => void;
  pendingOverlayModePreflightCount: () => number;
  releaseChatReply: () => void;
  resolveOverlayModePreflight: (index: number) => void;
  setOverlayAnchor: (anchor: string) => void;
  setOverlayNotch: (notch: OverlayNotchGeometry | null) => void;
  setPolishStatus: (state: string) => void;
}

type EchoTestApi = CoreTestApi & AccessibilityTestApi & IslandTestApi;

type CommandResponse = (args?: unknown) => unknown;

interface EchoTestState {
  accessibilityCheckFailuresRemaining: number;
  accessibilityCheckResolvers: Array<(granted: boolean) => void>;
  accessibilityChecksToDefer: number;
  accessibilityPermission: unknown;
  buildOverlaySurface: (mode: string) => unknown;
  callbacks: Map<number, (payload: unknown) => void>;
  chatContextResponse: unknown;
  chatLeftOut: number;
  chatReply: string;
  chatReplyResolvers: Array<() => void>;
  chatToolRuns: unknown;
  commands: string[];
  emitOverlaySurface: (mode: string) => void;
  eventListeners: Map<string, Map<number, (payload: unknown) => void>>;
  exactResponses: Map<string, CommandResponse>;
  holdsChatReply: boolean;
  invocations: EchoInvocation[];
  invokeDefaults: Record<string, unknown>;
  nextCallbackId: number;
  nextEventId: number;
  overlayAnchor: string;
  overlayHidden: boolean;
  overlayMode: string;
  overlayModePreflightResolvers: Array<() => void>;
  overlayModePreflightsToDefer: number;
  overlayNotch: OverlayNotchGeometry | null;
  pastChats: unknown;
  polishStatus: string;
  registerEvent: (args: unknown) => number;
  respond: (command: string, args?: unknown) => unknown;
  surfaceEventFor: (mode: string) => string;
  unregisterEvent: (args: unknown) => null;
}

declare global {
  interface Window {
    __ECHO_TEST__: EchoTestApi;
    __ECHO_TEST_STATE__: EchoTestState;
  }
}

const installEchoTestState = (invokeDefaults: Record<string, unknown>) => {
  window.__ECHO_TEST_STATE__ = {
    accessibilityCheckFailuresRemaining: 0,
    accessibilityCheckResolvers: [],
    accessibilityChecksToDefer: 0,
    accessibilityPermission: true,
    buildOverlaySurface: () => null,
    callbacks: new Map(),
    chatContextResponse: { context: null, generation: 1, state: "ready" },
    chatLeftOut: 0,
    chatReply: "Qwen3 4B reply",
    chatReplyResolvers: [],
    chatToolRuns: [],
    commands: [],
    emitOverlaySurface: () => undefined,
    eventListeners: new Map(),
    exactResponses: new Map(),
    holdsChatReply: false,
    invocations: [],
    invokeDefaults,
    nextCallbackId: 1,
    nextEventId: 1,
    overlayAnchor: "right",
    overlayHidden: false,
    overlayMode: "compact",
    overlayModePreflightResolvers: [],
    overlayModePreflightsToDefer: 0,
    overlayNotch: null,
    pastChats: [],
    polishStatus: "not_downloaded",
    registerEvent: () => 0,
    respond: () => null,
    surfaceEventFor: () => "overlay-surface",
    unregisterEvent: () => null,
  };
};

// The harness runs each setup from its source text, so this one brings the defaults with it.
export const setupEchoTestState = {
  toString: () =>
    `() => (${installEchoTestState.toString()})(${JSON.stringify(INVOKE_DEFAULTS)})`,
};

// ?accessibility=denied|invalid, ?polish=<state>, ?chatReply=…, ?chatTools=<json>, ?selectedContext=…
export const setupQueryState = () => {
  const state = window.__ECHO_TEST_STATE__;
  const query = new URLSearchParams(window.location.search);
  const accessibility = query.get("accessibility");
  state.accessibilityPermission =
    accessibility === "invalid" ? "invalid" : accessibility !== "denied";
  state.chatReply = query.get("chatReply") ?? state.chatReply;
  state.chatToolRuns = JSON.parse(query.get("chatTools") ?? "[]");
  state.polishStatus = query.get("polish") ?? state.polishStatus;
  const selectedContext = query.get("selectedContext");
  if (selectedContext !== null) {
    state.chatContextResponse = {
      context: { source: "selection", text: selectedContext, rest: null },
      generation: 1,
      state: "ready",
    };
  }
};
