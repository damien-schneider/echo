import { EditorView } from "@codemirror/view";

/** CodeMirror wearing the field's own type and colours, so it reads as any other field. */
export const fieldTheme = EditorView.theme({
  "&.cm-focused": { outline: "none" },
  ".cm-content": {
    caretColor: "var(--e-fg-1)",
    minHeight: "82px",
    padding: "8px 14px",
  },
  ".cm-line": { padding: "0" },
  ".cm-panels": {
    backgroundColor: "transparent",
    color: "inherit",
  },
  ".cm-panels.cm-panels-top": { borderBottom: "1px solid var(--e-edge)" },
  ".cm-placeholder": { color: "var(--e-fg-3)" },
  ".cm-scroller": {
    fontFamily: "inherit",
    lineHeight: "inherit",
    maxHeight: "320px",
    overflow: "auto",
  },
  ".cm-searchMatch": { backgroundColor: "var(--e-fill-3)" },
  ".cm-searchMatch.cm-searchMatch-selected": {
    backgroundColor: "var(--e-lit)",
    color: "var(--e-on-lit)",
  },
  "&.cm-tooltip, .cm-tooltip": {
    backgroundColor: "var(--e-surface-hi)",
    border: "1px solid var(--e-edge)",
    borderRadius: "12px",
    boxShadow: "0 8px 24px var(--e-shadow-2)",
    color: "var(--e-fg-1)",
    overflow: "hidden",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": {
    fontFamily: "inherit",
    fontSize: "13px",
    padding: "4px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
    borderRadius: "8px",
    display: "flex",
    gap: "12px",
    justifyContent: "space-between",
    padding: "6px 8px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": {
    backgroundColor: "var(--e-fill-2)",
    color: "var(--e-fg-1)",
  },
  ".cm-completionDetail": {
    color: "var(--e-fg-3)",
    fontStyle: "normal",
    marginLeft: "0",
  },
  ".cm-completionMatchedText": {
    fontWeight: "600",
    textDecoration: "none",
  },
});
