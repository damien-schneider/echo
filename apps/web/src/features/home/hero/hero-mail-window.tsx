import { cn } from "@/lib/cn";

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

const trafficLights = ["bg-[#ff5f57d9]", "bg-[#febc2ed9]", "bg-[#28c840d9]"];

function MessageList() {
  return (
    <ul className="hidden w-80 shrink-0 flex-col gap-0.5 p-2 md:flex">
      {inboxMessages.map((message, position) => {
        const isOpen = position === 0;
        return (
          <li
            className={cn(
              "flex flex-col gap-[3px] rounded-xl px-3.5 py-3",
              isOpen && "bg-surface-hi shadow-card"
            )}
            key={message.sender}
          >
            <span className="flex items-center">
              <span
                className={cn(
                  "flex-1 font-semibold text-[14px]",
                  isOpen ? "text-fg-1" : "text-fg-2"
                )}
              >
                {message.sender}
              </span>
              <span className="text-[12px] text-fg-3">{message.time}</span>
            </span>
            <span
              className={cn(
                "font-medium text-[13px]",
                isOpen ? "text-fg-1" : "text-fg-2"
              )}
            >
              {message.subject}
            </span>
            <span className="truncate text-[13px] text-fg-3">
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
      <span className="text-fg-3">{label}</span>
      <span className="font-medium text-fg-1">{value}</span>
    </p>
  );
}

// Any app works; a mail reply shows the dictated sentence landing at the cursor.
export function HeroMailWindow() {
  return (
    <div
      aria-label="A mail reply where Echo has just typed “Thanks for the notes from Thursday.” at the cursor"
      className="flex h-[480px] w-full flex-col overflow-hidden rounded-[20px] bg-surface shadow-window"
      role="img"
    >
      <div className="flex h-[52px] shrink-0 items-center gap-2 px-5">
        {trafficLights.map((color) => (
          <span className={cn("size-3 rounded-full", color)} key={color} />
        ))}
        <span className="flex-1 text-center font-medium text-[13px] text-fg-2">
          Re: Launch plan
        </span>
        <span className="w-[52px]" />
      </div>
      <div className="flex min-h-0 flex-1">
        <MessageList />
        <div className="flex flex-1 flex-col">
          <ComposeField label="To" value="Léa Martin" />
          <ComposeField label="Subject" value="Re: Launch plan" />
          <div className="flex flex-col gap-3.5 px-6 py-7 text-[16px] text-fg-1 leading-[1.5] md:px-8">
            <p>Hi Léa,</p>
            <p className="flex items-center gap-0.5">
              Thanks for the notes from Thursday.
              <span className="h-[22px] w-0.5 animate-caret rounded-[1px] bg-lit shadow-glow" />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
