import {
  autocompletion,
  type Completion,
  type CompletionSource,
  completionStatus,
  pickedCompletion,
  startCompletion,
} from "@codemirror/autocomplete";
import type { Extension } from "@codemirror/state";
import {
  Decoration,
  type DecorationSet,
  EditorView,
  MatchDecorator,
  ViewPlugin,
  type ViewUpdate,
} from "@codemirror/view";
import {
  isKnownVariable,
  PROMPT_VARIABLES,
  VARIABLE_PATTERN,
  variableTag,
} from "@/features/prompt-editor/variables/prompt-variables";

// Spread, not padding: a tag that turns known never pushes the text after it.
const KNOWN = Decoration.mark({
  class:
    "rounded-[3px] bg-e-fill-2 text-e-fg-1 shadow-[0_0_0_2px_var(--e-fill-2)]",
});
const UNKNOWN = Decoration.mark({
  class:
    "underline decoration-e-rec decoration-wavy decoration-from-font underline-offset-4",
});

const variableMarks = new MatchDecorator({
  decoration: ([, name = ""]) =>
    isKnownVariable(name.trim()) ? KNOWN : UNKNOWN,
  regexp: VARIABLE_PATTERN,
});

const highlightVariables = ViewPlugin.fromClass(
  class {
    marks: DecorationSet;
    constructor(view: EditorView) {
      this.marks = variableMarks.createDeco(view);
    }
    update(update: ViewUpdate) {
      this.marks = variableMarks.updateDeco(update, this.marks);
    }
  },
  { decorations: ({ marks }) => marks }
);

const CLOSING = "}}";

/** Takes over the braces already closed after the cursor, so picking never doubles them. */
const insertVariable = (
  view: EditorView,
  completion: Completion,
  range: { from: number; to: number }
) => {
  const isClosed =
    view.state.sliceDoc(range.to, range.to + CLOSING.length) === CLOSING;
  const to = isClosed ? range.to + CLOSING.length : range.to;
  view.dispatch({
    annotations: pickedCompletion.of(completion),
    changes: { from: range.from, insert: completion.label, to },
    scrollIntoView: true,
    selection: { anchor: range.from + completion.label.length },
    userEvent: "input.complete",
  });
};

const VARIABLE_OPTIONS = PROMPT_VARIABLES.map(
  ({ detail, name }): Completion => ({
    apply: (view, completion, from, to) =>
      insertVariable(view, completion, { from, to }),
    detail,
    label: variableTag(name),
  })
);

const OPENED_VARIABLE = /\{\{\s*\w*$/;
const VARIABLE_BEING_TYPED = /^\{\{\s*\w*$/;

const variableCompletion: CompletionSource = (context) => {
  const opened = context.matchBefore(OPENED_VARIABLE);
  return opened === null
    ? null
    : {
        from: opened.from,
        options: VARIABLE_OPTIONS,
        validFor: VARIABLE_BEING_TYPED,
      };
};

export const addVariable = (view: EditorView) => {
  view.dispatch(view.state.replaceSelection("{{"), {
    scrollIntoView: true,
    userEvent: "input.type",
  });
  view.focus();
  startCompletion(view);
};

const isTypingVariable = ({ state, transactions }: ViewUpdate) => {
  const { from, head } = state.selection.main;
  const beforeCursor = state.sliceDoc(state.doc.lineAt(from).from, head);
  return (
    transactions.some((transaction) => transaction.isUserEvent("input.type")) &&
    OPENED_VARIABLE.test(beforeCursor)
  );
};

/** Offered only inside {{: CodeMirror's own trigger answers every key, and would eat an Escape after it. */
const offerVariables = EditorView.updateListener.of((update) => {
  if (completionStatus(update.state) === null && isTypingVariable(update)) {
    startCompletion(update.view);
  }
});

export const promptVariables = (): Extension => [
  highlightVariables,
  offerVariables,
  autocompletion({
    activateOnTyping: false,
    icons: false,
    // the list only opens inside {{, so a quick Enter always means the variable
    interactionDelay: 0,
    override: [variableCompletion],
  }),
];
