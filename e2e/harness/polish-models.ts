export const QWEN_ID = "polish-qwen3-4b-instruct-2507";
export const GEMMA_ID = "polish-gemma-4-e2b-it";
export const MINICPM_ID = "polish-minicpm5-2b";

// The model as get_polish_status and polish-status-changed name it.
export const QWEN = {
  download_size_mb: 2497,
  id: QWEN_ID,
  name: "Qwen3 4B",
  supports_thinking: false,
  supports_voice_commands: true,
};
export const GEMMA = {
  download_size_mb: 3428,
  id: GEMMA_ID,
  name: "Gemma 4 E2B",
  supports_thinking: true,
  supports_voice_commands: false,
};
export const MINICPM = {
  download_size_mb: 1561,
  id: MINICPM_ID,
  name: "MiniCPM5-2B",
  supports_thinking: true,
  supports_voice_commands: false,
};

// The same model as a get_polish_models entry: nothing installed until a spec says so.
export const catalogEntry = (
  model: typeof QWEN,
  overrides: Record<string, unknown> = {}
) => ({
  ...model,
  description: `${model.name} description.`,
  is_active: false,
  is_downloaded: false,
  is_downloading: false,
  languages: { kind: "undocumented" },
  memory_mb: null,
  partial_download_mb: null,
  ...overrides,
});
