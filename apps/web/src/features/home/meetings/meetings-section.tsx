import type { ReactNode } from "react";
import { SectionHead, SiteSection } from "@/components/ui/section-heading";
import { LiveStage, StartStage } from "@/features/home/meetings/meeting-stages";
import { NotesStage } from "@/features/home/meetings/notes-stage";

interface MeetingStepProps {
  children: ReactNode;
  label: string;
  lead: string;
  title: string;
}

function MeetingStep({ children, label, lead, title }: MeetingStepProps) {
  return (
    <li className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="font-medium text-[14px] text-e-fg-3">{label}</p>
        <h3 className="font-semibold text-[24px] text-e-fg-1 leading-[1.2] sm:text-[28px]">
          {title}
        </h3>
        <p className="max-w-[560px] text-[16px] text-e-fg-2 leading-[1.55]">
          {lead}
        </p>
      </div>
      {children}
    </li>
  );
}

export function MeetingsSection() {
  return (
    <SiteSection
      className="flex flex-col gap-14"
      id="meetings"
      labelledBy="meetings-title"
    >
      <SectionHead
        id="meetings-title"
        lead="No bot joins and nothing is uploaded. Echo writes the meeting down on your computer as it happens, then lists the decisions and who does what."
        muted="Summarized when they end"
        title="Meetings, written down live"
      />
      <ol className="flex flex-col gap-20 lg:gap-[104px]">
        <MeetingStep
          label="Before the call"
          lead="Start a meeting from the island menu or the Meetings page. Echo records your microphone and, with call audio on, the call itself in Zoom, Meet, Teams or any other app."
          title="Start it from the island"
        >
          <StartStage />
        </MeetingStep>
        <MeetingStep
          label="During the call"
          lead="The transcript writes itself while the meeting runs. Your microphone shows as You and each voice on the call as Speaker 1, Speaker 2."
          title="Read along as people talk"
        >
          <LiveStage />
        </MeetingStep>
        <MeetingStep
          label="When it ends"
          lead="Press Stop and Echo goes over the recording again to tell each voice apart. Then the language model that polishes your text writes the summary, and the meeting is saved."
          title="Notes you can act on"
        >
          <NotesStage />
        </MeetingStep>
      </ol>
    </SiteSection>
  );
}
