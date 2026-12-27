import { history, historyKeymap, standardKeymap } from "@codemirror/commands";
import type { Extension } from "@codemirror/state";
import { EditorView, keymap, placeholder, tooltips } from "@codemirror/view";
import {
  type Ref,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { fieldTheme } from "@/features/prompt-editor/instruction/field-theme";
import { findBar } from "@/features/prompt-editor/instruction/find-bar";
import {
  addVariable,
  promptVariables,
} from "@/features/prompt-editor/instruction/variable-extension";

export interface CodeFieldHandle {
  addVariable: () => void;
  focus: () => void;
}

interface FieldIdentity {
  describedBy: string;
  labelledBy: string;
  placeholder: string;
}

interface CodeFieldProps extends FieldIdentity {
  onChange: (value: string) => void;
  ref?: Ref<CodeFieldHandle>;
  value: string;
}

/** Everything but Tab, which keeps moving focus to the next field. */
const editing = (): Extension => [
  history(),
  EditorView.lineWrapping,
  keymap.of([...standardKeymap, ...historyKeymap]),
];

const asField = (field: FieldIdentity): Extension => [
  placeholder(field.placeholder),
  EditorView.contentAttributes.of({
    "aria-describedby": field.describedBy,
    "aria-labelledby": field.labelledBy,
    spellcheck: "true",
  }),
];

const WINDOW_MARGIN = 8;

/** In the body, so the editor's own rounded corners never clip the variable list. */
const floatingList = () =>
  tooltips({
    parent: document.body,
    tooltipSpace: () => ({
      bottom: window.innerHeight - WINDOW_MARGIN,
      left: WINDOW_MARGIN,
      right: window.innerWidth - WINDOW_MARGIN,
      top: WINDOW_MARGIN,
    }),
  });

const reporting = (onChange: (value: string) => void) =>
  EditorView.updateListener.of((update) => {
    if (update.docChanged) {
      onChange(update.state.doc.toString());
    }
  });

const replaceText = (view: EditorView, value: string) => {
  const text = view.state.toText(value);
  if (!text.eq(view.state.doc)) {
    view.dispatch({
      changes: { from: 0, insert: text, to: view.state.doc.length },
      selection: { anchor: text.length },
    });
  }
};

/** CodeMirror as one controlled field; it owns its DOM, so an effect mounts and removes it. */
export function CodeField({
  describedBy,
  labelledBy,
  onChange,
  placeholder: hint,
  ref,
  value,
}: CodeFieldProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(null);
  const [initialText] = useState(value);
  const reportChange = useEffectEvent(onChange);

  useEffect(() => {
    if (host.current === null) {
      return;
    }
    const mounted = new EditorView({
      doc: initialText,
      extensions: [
        promptVariables(),
        findBar(),
        editing(),
        asField({ describedBy, labelledBy, placeholder: hint }),
        floatingList(),
        fieldTheme,
        reporting((text) => reportChange(text)),
      ],
      parent: host.current,
    });
    view.current = mounted;
    return () => {
      mounted.destroy();
      view.current = null;
    };
  }, [describedBy, hint, initialText, labelledBy]);

  useEffect(() => {
    if (view.current !== null) {
      replaceText(view.current, value);
    }
  }, [value]);

  useImperativeHandle(ref, () => ({
    addVariable: () => {
      if (view.current !== null) {
        addVariable(view.current);
      }
    },
    focus: () => view.current?.focus(),
  }));

  return <div ref={host} />;
}
