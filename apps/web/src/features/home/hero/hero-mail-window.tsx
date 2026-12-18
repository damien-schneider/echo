import { cn } from "@ctrl-ui/react/lib/cn";
import { Fragment, type ReactNode } from "react";
import { staggerDelay } from "@/components/motion/stagger";
import { Caret } from "@/components/product/caret";
import {
  dictatedWords,
  type HeroStep,
  isSentencePasted,
} from "@/features/home/hero/hero-script";

const inboxMessages = [
  {
    preview: "Here are my notes from Thursday's review…",
    sender: "Léa Martin",
    subject: "Launch plan",
    time: "10:24",
  },
  {
    preview: "Sharing the agenda so your team can add…",
    sender: "Northwind",
    subject: "Kickoff agenda",
    time: "9:02",
  },
  {
    preview: "Two options for the headline, which one…",
    sender: "Tom Becker",
    subject: "Pricing page copy",
    time: "Mon",
  },
  {
    preview: "ECH-412 Island stays hidden after sleep",
    sender: "Linear",
    subject: "3 issues assigned to you",
    time: "Mon",
  },
] as const;

const trafficLights = [
  "bg-e-traffic-close",
  "bg-e-traffic-min",
  "bg-e-traffic-max",
] as const;

function MessageList() {
  return (
    <ul className="hidden w-80 shrink-0 flex-col gap-0.5 p-2 md:flex">
      {inboxMessages.map((message, position) => {
        const isOpen = position === 0;
        return (
          <li
            className={cn(
              "flex flex-col gap-[3px] rounded-xl px-3.5 py-3",
              isOpen && "bg-e-surface-hi shadow-(--e-card-shadow)"
            )}
            key={message.sender}
          >
            <span className="flex items-center">
              <span
                className={cn(
                  "flex-1 font-semibold text-[14px]",
                  isOpen ? "text-e-fg-1" : "text-e-fg-2"
                )}
              >
                {message.sender}
              </span>
              <span className="text-[12px] text-e-fg-3">{message.time}</span>
            </span>
            <span
              className={cn(
                "font-medium text-[13px]",
                isOpen ? "text-e-fg-1" : "text-e-fg-2"
              )}
            >
              {message.subject}
            </span>
            <span className="truncate text-[13px] text-e-fg-3">
              {message.preview}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function ComposeField({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex h-12 items-center gap-3 px-6 text-[14px] md:px-8">
      <span className="text-e-fg-3">{label}</span>
      <span className="font-medium text-e-fg-1">{value}</span>
    </p>
  );
}

interface HeroMailWindowProps {
  island: ReactNode;
  step: HeroStep;
}

// Echo pastes at the cursor: the sentence lands word by word, then clears for the next take.
function PastedSentence({ step }: { step: HeroStep }) {
  const isPasted = isSentencePasted(step);
  return (
    <p className="relative">
      <Caret
        className="absolute top-0.5 left-0 h-[22px]"
        isVisible={!isPasted}
      />
      {dictatedWords.map((word, position) => (
        <Fragment key={word.id}>
          {position > 0 && " "}
          <span
            className={cn(
              "transition-opacity",
              isPasted
                ? cn("opacity-100 duration-(--e-dur-2)", staggerDelay(position))
                : "opacity-0 duration-(--e-dur-1) ease-(--e-ease-in)"
            )}
          >
            {word.text}
          </span>
        </Fragment>
      ))}
      <Caret
        className={cn(
          "ml-0.5 h-[22px] align-[-5px]",
          isPasted && staggerDelay(dictatedWords.length)
        )}
        isVisible={isPasted}
      />
    </p>
  );
}

// Any app works; a mail reply shows the dictated sentence landing at the cursor.
export function HeroMailWindow({ island, step }: HeroMailWindowProps) {
  return (
    <div className="relative flex h-[480px] w-full flex-col overflow-hidden rounded-[20px] bg-e-surface shadow-(--e-window-shadow)">
      {island}
      <div
        aria-label="A mail reply where Echo types your dictated sentence at the cursor"
        className="flex min-h-0 flex-1 flex-col"
        role="img"
      >
        <div className="flex h-[52px] shrink-0 items-center gap-2 px-5">
          {trafficLights.map((color) => (
            <span className={cn("size-3 rounded-full", color)} key={color} />
          ))}
          <span className="hidden flex-1 text-center font-medium text-[13px] text-e-fg-2 min-[1180px]:block">
            Re: Launch plan
          </span>
          {/* Balances the traffic lights; the demo's pause control sits over it. */}
          <span className="ml-auto w-[52px]" />
        </div>
        <div className="flex min-h-0 flex-1">
          <MessageList />
          <div className="flex flex-1 flex-col">
            <ComposeField label="To" value="Léa Martin" />
            <ComposeField label="Subject" value="Re: Launch plan" />
            <div className="flex flex-col gap-3.5 px-6 py-7 text-[16px] text-e-fg-1 leading-[1.5] md:px-8">
              <p>Hi Léa,</p>
              <PastedSentence step={step} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
