import type { ReactNode } from "react";

const decisions = [
  "The launch moves to Monday at 10.",
  "Northwind joins the launch review.",
] as const;

const actionItems = [
  { owner: "Léa", task: "Send Northwind the invite today." },
  { owner: "Tom", task: "Final pricing copy by Friday." },
  { owner: "Unassigned", task: "Update the launch checklist." },
] as const;

const openQuestions = [
  "Does the press note go out Monday or Tuesday?",
] as const;

function NotesGroup({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      <h4 className="font-medium text-[13px] text-fg-3">{label}</h4>
      {children}
    </div>
  );
}

function Points({ points }: { points: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {points.map((point) => (
        <li
          className="flex gap-3.5 text-[16px] text-fg-1 leading-[1.55]"
          key={point}
        >
          <span className="flex h-[25px] w-1.5 shrink-0 items-center">
            <span className="size-[5px] rounded-full bg-fg-3" />
          </span>
          {point}
        </li>
      ))}
    </ul>
  );
}

export function NotesStage() {
  return (
    <article
      aria-label="Example meeting notes"
      className="flex flex-col gap-7 rounded-[24px] bg-surface px-5 pt-7 pb-8 shadow-stage sm:px-10"
    >
      <header className="flex flex-wrap items-center gap-2.5">
        <p className="flex-1 font-semibold text-[15px] text-fg-1">
          Launch review
        </p>
        <span className="font-mono text-[12px] text-fg-3">
          32 min · You, Léa, Tom
        </span>
      </header>
      <div className="flex max-w-[720px] flex-col gap-7">
        <NotesGroup label="TL;DR">
          <p className="text-[18px] text-fg-1 leading-[1.5]">
            The launch moves to Monday so Northwind can join the review. The
            pricing copy is the last open piece.
          </p>
        </NotesGroup>
        <NotesGroup label="Decisions">
          <Points points={decisions} />
        </NotesGroup>
        <NotesGroup label="Action items">
          <dl className="flex flex-col gap-2.5 text-[16px] text-fg-1 leading-[1.55]">
            {actionItems.map((item) => (
              <div className="flex gap-4" key={item.owner}>
                <dt className="w-28 shrink-0 font-semibold">{item.owner}</dt>
                <dd>{item.task}</dd>
              </div>
            ))}
          </dl>
        </NotesGroup>
        <NotesGroup label="Open questions">
          <Points points={openQuestions} />
        </NotesGroup>
      </div>
      <footer className="flex items-center gap-3.5">
        <span className="flex h-7 items-center rounded-full bg-linear-to-b from-raised-hi to-raised px-[11px] font-medium text-[12.5px] text-fg-1 shadow-raised">
          Export
        </span>
        <span className="text-[13px] text-fg-3">Markdown, TXT, SRT or VTT</span>
      </footer>
    </article>
  );
}
