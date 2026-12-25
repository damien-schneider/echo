import { Button } from "@ctrl-ui/react/ui/button";
import { Input } from "@ctrl-ui/react/ui/input";
import { DotIcon } from "@echo/ui/dot-icon";
import { type FormEvent, useState } from "react";
import { MicrophoneSelector } from "@/components/settings/microphone-selector";
import { VoxtralRow } from "@/features/meetings/settings/meeting-model-settings";
import {
  CallAudioRow,
  WriteSummaryRow,
} from "@/features/meetings/settings/recording-rows";
import { SettingsSection } from "@/features/settings/settings-section";
import { reportFailure } from "@/lib/async/report-failure";
import { useMeetingStore } from "@/stores/meeting-store";

function StartMeeting() {
  const startMeeting = useMeetingStore((state) => state.startMeeting);
  const [title, setTitle] = useState("");
  const [starting, setStarting] = useState(false);
  const start = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStarting(true);
    try {
      await startMeeting(title.trim() || undefined);
      setTitle("");
    } catch (error) {
      reportFailure("start the meeting", error);
    } finally {
      setStarting(false);
    }
  };
  return (
    <form
      className="flex items-center gap-2 px-6"
      onSubmit={(event) => {
        start(event).catch(() => undefined);
      }}
    >
      <Input
        aria-label="Meeting title"
        className="min-w-0 flex-1"
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Meeting title (optional)"
        size="md"
        value={title}
      />
      <Button disabled={starting} size="md" type="submit" variant="solid">
        <DotIcon name="microphone" />
        {starting ? "Starting…" : "Start"}
      </Button>
    </form>
  );
}

export function NewMeetingCard() {
  return (
    <>
      <div className="flex flex-col gap-3">
        <SettingsSection
          description="Records until you stop it, then writes the transcript."
          title="New meeting"
        />
        <StartMeeting />
      </div>
      <SettingsSection
        description="Changes apply to the next meeting."
        title="Recording"
      >
        <MicrophoneSelector
          description="Your voice. It shows as You in the transcript."
          showLevel
        />
        <CallAudioRow />
        <WriteSummaryRow />
        <VoxtralRow compact />
      </SettingsSection>
    </>
  );
}
