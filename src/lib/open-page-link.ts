import { invoke } from "@tauri-apps/api/core";

/** Through Rust, which opens it without handing Echo's own environment to the browser. */
export const openPageLink = (link: string) =>
  invoke("open_page_link", { link });
