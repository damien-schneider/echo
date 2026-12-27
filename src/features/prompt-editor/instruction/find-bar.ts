import {
  closeSearchPanel,
  findNext,
  findPrevious,
  getSearchQuery,
  openSearchPanel,
  SearchQuery,
  search,
  setSearchQuery,
} from "@codemirror/search";
import type { Extension } from "@codemirror/state";
import { type EditorView, keymap, type Panel } from "@codemirror/view";

const findInput = (view: EditorView) => {
  const input = document.createElement("input");
  input.type = "text";
  input.placeholder = "Find";
  input.setAttribute("aria-label", "Find");
  // pressing the keys again comes back to the field that carries this attribute
  input.setAttribute("main-field", "true");
  input.className =
    "type-body-sm min-w-0 flex-1 bg-transparent text-e-fg-1 outline-none placeholder:text-e-fg-3";
  input.value = getSearchQuery(view.state).search;
  input.addEventListener("input", () =>
    view.dispatch({
      effects: setSearchQuery.of(new SearchQuery({ search: input.value })),
    })
  );
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      (event.shiftKey ? findPrevious : findNext)(view);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      closeSearchPanel(view);
    }
  });
  return input;
};

const createFindBar = (view: EditorView): Panel => {
  const dom = document.createElement("div");
  dom.className = "flex h-9 items-center px-3.5";
  const input = findInput(view);
  dom.append(input);
  return { dom, mount: () => input.select(), top: true };
};

export const findBar = (): Extension => [
  search({ createPanel: createFindBar, top: true }),
  keymap.of([
    // the rail's search listens for the same keys on the document
    { key: "Mod-f", run: openSearchPanel, stopPropagation: true },
    { key: "Mod-g", preventDefault: true, run: findNext, shift: findPrevious },
  ]),
];
