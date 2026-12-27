export const setupCommandResponder = () => {
  const state = window.__ECHO_TEST_STATE__;
  state.respond = (command, args) => {
    state.commands.push(command);
    state.invocations.push({ args, command });
    if (new URLSearchParams(window.location.search).get("reject") === command) {
      throw new Error(`Rejected ${command}`);
    }
    const exactResponse = state.exactResponses.get(command);
    if (exactResponse) {
      return exactResponse(args);
    }
    return command in state.invokeDefaults
      ? state.invokeDefaults[command]
      : null;
  };
};

export const setupAppResponses = () => {
  const state = window.__ECHO_TEST_STATE__;
  const checkAccessibility = () => {
    if (state.accessibilityChecksToDefer > 0) {
      state.accessibilityChecksToDefer -= 1;
      return new Promise<boolean>((resolve) => {
        state.accessibilityCheckResolvers.push(resolve);
      });
    }
    if (state.accessibilityCheckFailuresRemaining > 0) {
      state.accessibilityCheckFailuresRemaining -= 1;
      throw new Error("Transient Accessibility check failure");
    }
    return state.accessibilityPermission;
  };
  const responses: [string, (args?: unknown) => unknown][] = [
    [
      "plugin:macos-permissions|check_accessibility_permission",
      checkAccessibility,
    ],
    ["plugin:macos-permissions|request_accessibility_permission", () => null],
    ["plugin:store|get_store", () => 1],
    ["plugin:store|load", () => 1],
    ["plugin:store|get", () => [null, false]],
    ["plugin:store|has", () => false],
    ["plugin:event|listen", state.registerEvent],
    ["plugin:event|unlisten", state.unregisterEvent],
    ["get_shortcut_failures", () => []],
    [
      "get_system_abilities",
      () => ({
        canPaste: true,
        canReadSelections: true,
        canRecordTypedText: true,
        canRunVoiceCommands: true,
        canSaveWithDoubleShift: true,
      }),
    ],
  ];
  for (const [command, response] of responses) {
    state.exactResponses.set(command, response);
  }
};

export const setupPolishResponses = () => {
  const state = window.__ECHO_TEST_STATE__;
  const chatReply = () => ({
    answer: state.chatReply,
    left_out: state.chatLeftOut,
  });
  const responses: [string, (args?: unknown) => unknown][] = [
    [
      "get_polish_status",
      () => ({
        message: state.polishStatus,
        model: {
          download_size_mb: 2497,
          id: "polish-qwen3-4b-instruct-2507",
          name: "Qwen3 4B",
          supports_thinking: false,
          supports_voice_commands: true,
        },
        state: state.polishStatus,
      }),
    ],
    [
      "chat_with_polish_model",
      () =>
        state.holdsChatReply
          ? new Promise<unknown>((resolve) => {
              state.chatReplyResolvers.push(() => resolve(chatReply()));
            })
          : chatReply(),
    ],
    ["save_chat", () => 1],
    ["list_chats", () => state.pastChats],
    ["run_chat_tools", () => state.chatToolRuns],
    ["get_overlay_chat_context", () => state.chatContextResponse],
    ["download_polish_model", () => new Promise(() => undefined)],
    ["repair_polish_model", () => new Promise(() => undefined)],
  ];
  for (const [command, response] of responses) {
    state.exactResponses.set(command, response);
  }
};

// Both island windows drive their own frame through the same preflight handshake.
export const setupIslandModeResponses = () => {
  const state = window.__ECHO_TEST_STATE__;
  const prepareMode = (args: unknown) => {
    const mode =
      typeof args === "object" && args !== null && "mode" in args
        ? String(args.mode)
        : state.overlayMode;
    if (state.overlayModePreflightsToDefer > 0) {
      state.overlayModePreflightsToDefer -= 1;
      return new Promise<void>((resolve) => {
        state.overlayModePreflightResolvers.push(() => {
          state.emitOverlaySurface(mode);
          resolve();
        });
      });
    }
    state.emitOverlaySurface(mode);
    return null;
  };
  const responses: [string, (args?: unknown) => unknown][] = [
    [
      "get_recording_overlay_surface",
      () => state.buildOverlaySurface(state.overlayMode),
    ],
    ["set_recording_overlay_mode", prepareMode],
    ["settle_recording_overlay_mode", () => null],
    [
      "get_overlay_notification_surface",
      () =>
        state.surfaceEventFor(state.overlayMode) === "overlay-surface"
          ? null
          : state.buildOverlaySurface(state.overlayMode),
    ],
    ["set_overlay_notification_mode", prepareMode],
    ["settle_overlay_notification_mode", () => null],
    ["warn_from_overlay", () => null],
  ];
  for (const [command, response] of responses) {
    state.exactResponses.set(command, response);
  }
};

export const setupNotificationRequestResponses = () => {
  const state = window.__ECHO_TEST_STATE__;
  let request: { generation: number; surface: string } | null = null;
  let generation = 0;
  const requestFromQuery = () => {
    const surface = new URLSearchParams(window.location.search).get(
      "notificationRequest"
    );
    return surface === "chat" || surface === "panel"
      ? { generation: 1, surface }
      : null;
  };
  const announce = (payload: typeof request) => {
    const event = "overlay-notification-request";
    for (const callback of state.eventListeners.get(event)?.values() ?? []) {
      callback({ event, id: 0, payload });
    }
  };
  state.exactResponses.set(
    "get_overlay_notification_request",
    () => request ?? requestFromQuery()
  );
  state.exactResponses.set("hide_overlay_notification", () => {
    request = null;
    return null;
  });
  state.exactResponses.set("request_overlay_notification", (args) => {
    generation += 1;
    request = {
      generation,
      surface:
        typeof args === "object" && args !== null && "surface" in args
          ? String(args.surface)
          : "chat",
    };
    announce(request);
    return null;
  });
};
