import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  meetingDate,
  wholeMinutes,
} from "@/features/meetings/lib/meeting-format";
import { MetaLine } from "@/features/meetings/shared/meta-line";
import { openMeeting } from "@/features/meetings/shared/open-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { SettingsSection } from "@/features/settings/settings-section";
import type { Meeting } from "@/lib/types";
import { clockTime, dayLabel } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

const PREVIEW_COUNT = 3;

const PreviewRow = ({ meeting }: { meeting: Meeting }) => {
  const date = meetingDate(meeting);
  const minutes = wholeMinutes(meeting.duration_ms ?? 0);
  return (
    <li>
      <button
        className="hover-fill pressable flex w-full items-center gap-3.5 rounded-(--radius-panel) px-3 py-3 text-left"
        onClick={() => openMeeting(meeting.id)}
        type="button"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-semibold text-[13.5px] text-e-fg-1">
            {meeting.title}
          </span>
          <MetaLine
            lead={dayLabel(date, new Date())}
            parts={[clockTime(date)]}
          />
        </span>
        <span className="flex w-16 items-end justify-end gap-1">
          <span className="font-dot font-extrabold text-[22px] text-e-fg-1 leading-none">
            {minutes}
          </span>
          <span className="text-[11px] text-e-fg-3">min</span>
        </span>
        <DotIcon className="text-e-fg-3" name="chevron-right" size={14} />
      </button>
    </li>
  );
};

export const PastPreview = () => {
  const meetings = useMeetingStore((s) => s.meetings);
  const openPage = useNavigationStore((s) => s.openPage);
  const finished = meetings.filter((meeting) => meeting.status !== "recording");
  if (finished.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          finished.length > PREVIEW_COUNT ? (
            <Button
              onClick={() => openPage("meetings", "past")}
              size="sm"
              variant="ghost"
            >
              See all {finished.length}
            </Button>
          ) : null
        }
        title="Past meetings"
      />
      <ul className="flex flex-col px-3 py-1.5">
        {finished.slice(0, PREVIEW_COUNT).map((meeting) => (
          <PreviewRow key={meeting.id} meeting={meeting} />
        ))}
      </ul>
    </div>
  );
};
