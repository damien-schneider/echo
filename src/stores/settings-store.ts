import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { load as LoadFn } from "@tauri-apps/plugin-store";
import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { readCommand } from "@/lib/async/load-state";
import { reportFailure } from "@/lib/async/report-failure";
import {
  type AudioDevice,
  AudioDeviceSchema,
  type Settings,
} from "@/lib/types";
import {
  SETTING_DEFAULTS,
  type SettingDefaults,
} from "@/stores/setting-defaults";
import { runSettingUpdater } from "@/stores/setting-updaters";

let cachedStorePromise: ReturnType<typeof LoadFn> | null = null;
const getSettingsStore = () => {
  if (!cachedStorePromise) {
    cachedStorePromise = import("@tauri-apps/plugin-store").then(({ load }) =>
      load("settings_store.json", {
        autoSave: false,
        defaults: SETTING_DEFAULTS,
      })
    );
  }
  return cachedStorePromise;
};

const DEFAULT_AUDIO_DEVICE: AudioDevice = {
  index: "default",
  is_default: true,
  name: "Default",
};

const omitKey = (
  record: Record<string, boolean>,
  key: string
): Record<string, boolean> => {
  const { [key]: _, ...rest } = record;
  return rest;
};

const withBinding = (
  settings: Settings | null,
  id: string,
  combo: string
): Settings | null => {
  const existing = settings?.bindings[id];
  if (!(settings && existing)) {
    return settings;
  }
  return {
    ...settings,
    bindings: {
      ...settings.bindings,
      [id]: { ...existing, current_binding: combo },
    },
  };
};

const announceShortcutFailure = (error: unknown) =>
  reportFailure("change the shortcut", error);

const readSettings = async (): Promise<Settings | null> => {
  const store = await getSettingsStore();
  const settings = await store.get<Settings>("settings");
  if (!settings) {
    return null;
  }

  const [
    microphoneMode,
    selectedMicrophone,
    clamshellMicrophone,
    selectedOutputDevice,
  ] = await Promise.allSettled([
    readCommand("get_microphone_mode", z.boolean()),
    readCommand("get_selected_microphone", z.string()),
    readCommand("get_clamshell_microphone", z.string()),
    readCommand("get_selected_output_device", z.string()),
  ]);

  const mergedSettings: Settings = {
    ...settings,
    always_on_microphone:
      microphoneMode.status === "fulfilled" ? microphoneMode.value : false,
    clamshell_microphone:
      clamshellMicrophone.status === "fulfilled"
        ? clamshellMicrophone.value
        : "Default",
    selected_microphone:
      selectedMicrophone.status === "fulfilled"
        ? selectedMicrophone.value
        : "Default",
    selected_output_device:
      selectedOutputDevice.status === "fulfilled"
        ? selectedOutputDevice.value
        : "Default",
  };

  return import.meta.env.DEV
    ? { ...mergedSettings, debug_mode: true }
    : mergedSettings;
};

const latestChange = new Map<keyof Settings, symbol>();

/** Rust sends it after writing settings itself: an island drag, a voice command. */
export const SETTINGS_CHANGED_EVENT = "settings-changed";

let followsChanges = false;

const followChanges = (refresh: () => Promise<void>) => {
  if (followsChanges) {
    return;
  }
  followsChanges = true;
  listen(SETTINGS_CHANGED_EVENT, () => refresh()).catch((error: unknown) => {
    followsChanges = false;
    console.error("Failed to follow settings changes:", error);
  });
};

interface SettingsStore {
  audioDevices: AudioDevice[];
  checkCustomSounds: () => Promise<void>;
  customSounds: { start: boolean; stop: boolean };
  /** Loads settings and keeps them current; enough for a window that only reads them. */
  followSettings: () => Promise<void>;
  initialize: () => Promise<void>;
  isLoading: boolean;
  isUpdating: Record<string, boolean>;
  outputDevices: AudioDevice[];
  playTestSound: (soundType: "start" | "stop") => Promise<void>;
  refreshAudioDevices: () => Promise<void>;
  refreshOutputDevices: () => Promise<void>;
  refreshSettings: () => Promise<void>;
  resetBinding: (id: string) => Promise<void>;
  resetSetting: (key: keyof Settings) => Promise<void>;
  settings: Settings | null;
  updateBinding: (id: string, binding: string) => Promise<void>;
  updateSetting: (
    key: keyof Settings,
    value: Settings[keyof Settings]
  ) => Promise<void>;
}

/** isUpdating key of a shortcut while it is changed or reset. */
const bindingUpdateKey = (id: string) => `binding_${id}`;

const CustomSoundsSchema = z.object({ start: z.boolean(), stop: z.boolean() });

const AudioDevicesSchema = AudioDeviceSchema.array();

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  audioDevices: [],

  checkCustomSounds: async () => {
    try {
      const sounds = await readCommand(
        "check_custom_sounds",
        CustomSoundsSchema
      );
      set({ customSounds: sounds });
    } catch (error) {
      console.error("Failed to check custom sounds:", error);
    }
  },
  customSounds: { start: false, stop: false },

  followSettings: async () => {
    const { refreshSettings } = get();
    followChanges(refreshSettings);
    await refreshSettings();
  },

  initialize: async () => {
    // Idempotent: prevents 32 concurrent calls from useSettings consumers.
    const { isLoading } = get();
    if (!isLoading) {
      return;
    }
    set({ isLoading: false });

    const {
      followSettings,
      refreshAudioDevices,
      refreshOutputDevices,
      checkCustomSounds,
    } = get();
    await Promise.all([
      followSettings(),
      refreshAudioDevices(),
      refreshOutputDevices(),
      checkCustomSounds(),
    ]);
  },
  isLoading: true,
  isUpdating: {},
  outputDevices: [],

  playTestSound: async (soundType) => {
    try {
      await invoke("play_test_sound", { soundType });
    } catch (error) {
      reportFailure("play the sound", error);
    }
  },

  refreshAudioDevices: async () => {
    try {
      const devices = await readCommand(
        "get_available_microphones",
        AudioDevicesSchema
      );
      const devicesWithDefault = [
        DEFAULT_AUDIO_DEVICE,
        ...devices.filter((d) => d.name !== "Default" && d.name !== "default"),
      ];
      set({ audioDevices: devicesWithDefault });
    } catch (error) {
      console.error("Failed to load audio devices:", error);
      set({ audioDevices: [DEFAULT_AUDIO_DEVICE] });
    }
  },

  refreshOutputDevices: async () => {
    try {
      const devices = await readCommand(
        "get_available_output_devices",
        AudioDevicesSchema
      );
      const devicesWithDefault = [
        DEFAULT_AUDIO_DEVICE,
        ...devices.filter((d) => d.name !== "Default" && d.name !== "default"),
      ];
      set({ outputDevices: devicesWithDefault });
    } catch (error) {
      console.error("Failed to load output devices:", error);
      set({ outputDevices: [DEFAULT_AUDIO_DEVICE] });
    }
  },

  refreshSettings: async () => {
    try {
      const settings = await readSettings();
      set(settings ? { isLoading: false, settings } : { isLoading: false });
    } catch (error) {
      console.error("Failed to load settings:", error);
      set({ isLoading: false });
    }
  },

  resetBinding: async (id) => {
    const updateKey = bindingUpdateKey(id);
    set((state) => ({
      isUpdating: { ...state.isUpdating, [updateKey]: true },
    }));

    try {
      await invoke("reset_binding", { id });
      await get().refreshSettings();
    } catch (error) {
      console.error(`Failed to reset binding ${id}:`, error);
      announceShortcutFailure(error);
    } finally {
      set((state) => ({ isUpdating: omitKey(state.isUpdating, updateKey) }));
    }
  },

  resetSetting: async (key) => {
    const defaults: Partial<Settings> = SETTING_DEFAULTS;
    const defaultValue = defaults[key];
    if (defaultValue !== undefined) {
      await get().updateSetting(key, defaultValue);
    }
  },

  settings: null,

  updateBinding: async (id, binding) => {
    const updateKey = bindingUpdateKey(id);
    const originalBinding = get().settings?.bindings[id]?.current_binding;

    set((state) => ({
      isUpdating: { ...state.isUpdating, [updateKey]: true },
      settings: withBinding(state.settings, id, binding),
    }));

    try {
      const stored = await readCommand("change_binding", z.string(), {
        binding,
        id,
      });
      set((state) => ({
        settings: withBinding(state.settings, id, stored),
      }));
    } catch (error) {
      console.error(`Failed to update binding ${id}:`, error);
      announceShortcutFailure(error);
      if (originalBinding !== undefined) {
        set((state) => ({
          settings: withBinding(state.settings, id, originalBinding),
        }));
      }
    } finally {
      set((state) => ({ isUpdating: omitKey(state.isUpdating, updateKey) }));
    }
  },

  updateSetting: async (key, value) => {
    const updateKey = String(key);
    const originalValue = get().settings?.[key];
    const change = Symbol(updateKey);
    latestChange.set(key, change);

    set((state) => ({
      isUpdating: { ...state.isUpdating, [updateKey]: true },
      settings: state.settings ? { ...state.settings, [key]: value } : null,
    }));

    try {
      const wasUpdated = await runSettingUpdater(key, value);
      if (!wasUpdated && key !== "bindings") {
        console.warn(`No handler for setting: ${updateKey}`);
      }
    } catch (error) {
      console.error(`Failed to update setting ${updateKey}:`, error);
      reportFailure("apply this setting", error);
      const held = await readSettings().catch(() => null);
      if (latestChange.get(key) === change) {
        set((state) => ({
          settings: state.settings
            ? { ...state.settings, [key]: held ? held[key] : originalValue }
            : null,
        }));
      }
    } finally {
      set((state) => ({ isUpdating: omitKey(state.isUpdating, updateKey) }));
    }
  },
}));

// single-value subscriptions — a whole-store selector cascades re-renders across every consumer

/** For windows that only read settings: loads them once and follows Rust's writes. */
export const useFollowSettings = () => {
  useEffect(() => {
    useSettingsStore.getState().followSettings();
  }, []);
};

export function useSetting<K extends keyof Settings>(
  key: K
): Settings[K] | undefined {
  return useSettingsStore((s) => s.settings?.[key]);
}

/** A setting's value, or the store's default until settings load. */
export function useSettingOrDefault<K extends keyof SettingDefaults>(key: K) {
  return useSettingsStore((s) => {
    const settings: SettingDefaults | null = s.settings;
    return settings?.[key] ?? SETTING_DEFAULTS[key];
  });
}

export function useIsSettingUpdating(key: string): boolean {
  return useSettingsStore((s) => Boolean(s.isUpdating[key]));
}

export const useIsBindingUpdating = (id: string) =>
  useIsSettingUpdating(bindingUpdateKey(id));

export function useSettingsActions() {
  return useSettingsStore(
    useShallow((s) => ({
      resetBinding: s.resetBinding,
      resetSetting: s.resetSetting,
      updateBinding: s.updateBinding,
      updateSetting: s.updateSetting,
    }))
  );
}
