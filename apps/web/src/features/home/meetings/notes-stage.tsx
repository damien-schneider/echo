import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { DemoToggle, demoAttributes } from "@/components/motion/demo-toggle";
import { staggerDelay } from "@/components/motion/stagger";
import { useStage } from "@/components/motion/use-stage";
import { MockButton } from "@/components/product/mock-button";
import {
  stageClass,
  stageToggleClass,
} from "@/features/home/meetings/meeting-stages";

// After Stop, the language model writes the notes group by group.
const notesSteps = [
  { id: "written", ms: 3800 },
  { id: "summarizing", ms: 1500 },
] as const;

function writtenClass(isWritten: boolean, position: number) {
  return cn(
    "transition-opacity",
    isWritten
      ? cn("opacity-100 duration-(--e-dur-3)", staggerDelay(position * 3))
      : "opacity-0 duration-(--e-dur-1)"
  );
}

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
  className,
  label,
}: {
  children: ReactNode;
  className: string;
  label: string;
}) {
  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <h4 className="font-medium text-[13px] text-e-fg-3">{label}</h4>
      {children}
    </div>
  );
}

function Points({ points }: { points: readonly string[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {points.map((point) => (
        <li
          className="flex gap-3.5 text-[16px] text-e-fg-1 leading-[1.55]"
          key={point}
        >
          <span className="flex h-[25px] w-1.5 shrink-0 items-center">
            <span className="size-[5px] rounded-full bg-e-fg-3" />
          </span>
          {point}
        </li>
      ))}
    </ul>
  );
}

function NotesBody({ isWritten }: { isWritten: boolean }) {
  return (
    <div className="flex max-w-[720px] flex-col gap-7">
      <NotesGroup className={writtenClass(isWritten, 0)} label="TL;DR">
        <p className="text-[18px] text-e-fg-1 leading-[1.5]">
          The launch moves to Monday so Northwind can join the review. The
          pricing copy is the last open piece.
        </p>
      </NotesGroup>
      <NotesGroup className={writtenClass(isWritten, 1)} label="Decisions">
        <Points points={decisions} />
      </NotesGroup>
      <NotesGroup className={writtenClass(isWritten, 2)} label="Action items">
        <dl className="flex flex-col gap-2.5 text-[16px] text-e-fg-1 leading-[1.55]">
          {actionItems.map((item) => (
            <div className="flex gap-4" key={item.owner}>
              <dt className="w-28 shrink-0 font-semibold">{item.owner}</dt>
              <dd>{item.task}</dd>
            </div>
          ))}
        </dl>
      </NotesGroup>
      <NotesGroup className={writtenClass(isWritten, 3)} label="Open questions">
        <Points points={openQuestions} />
      </NotesGroup>
    </div>
  );
}

export function NotesStage() {
  const stage = useStage(notesSteps);
  const isWritten = stage.id === "written";
  return (
    <div className="relative" ref={stage.ref} {...demoAttributes(stage)}>
      <article
        aria-label="Example meeting notes"
        className={cn(
          stageClass,
          "flex flex-col gap-7 px-5 pt-7 pb-8 sm:px-10"
        )}
      >
        <header className="flex flex-wrap items-center gap-2.5">
          <p className="flex-1 font-semibold text-[15px] text-e-fg-1">
            Launch review
          </p>
          <span className="grid font-mono text-[12px] text-e-fg-3 *:col-start-1 *:row-start-1 *:text-right *:transition-opacity *:duration-(--e-dur-2)">
            <span className={isWritten ? "opacity-100" : "opacity-0"}>
              32 min · 3 speakers
            </span>
            <span className={isWritten ? "opacity-0" : "opacity-100"}>
              Writing notes…
            </span>
          </span>
        </header>
        <NotesBody isWritten={isWritten} />
        <footer className="flex items-center gap-3.5 pr-10">
          <MockButton>Export</MockButton>
          <span className="text-[13px] text-e-fg-3">
            Markdown, TXT, SRT or VTT
          </span>
        </footer>
      </article>
      <DemoToggle className={stageToggleClass} stage={stage} />
    </div>
  );
}
