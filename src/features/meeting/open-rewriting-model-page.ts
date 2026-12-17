import { emit } from "@tauri-apps/api/event";

/** Summaries run on the rewriting model, which is chosen in Selection › Model. */
export const OPEN_REWRITING_MODEL_LABEL = "Choose model";

export const openRewritingModelPage = () =>
  emit("open-settings-section", "selection/model");
