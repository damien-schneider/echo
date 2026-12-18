import { Button } from "@ctrl-ui/react/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@ctrl-ui/react/ui/dropdown-menu";
import { DotIcon } from "@echo/ui/dot-icon";
import { useState } from "react";
import { reportFailure } from "@/lib/async/report-failure";
import type { ExportFormat } from "@/lib/types";
import { useMeetingStore } from "@/stores/meeting-store";

const TRANSCRIPT_FORMATS = [
  { extension: "txt", label: "Text", value: "txt" },
  { extension: "md", label: "Markdown", value: "markdown" },
  { extension: "srt", label: "Subtitles (SRT)", value: "srt" },
  { extension: "vtt", label: "Subtitles (VTT)", value: "vtt" },
] as const satisfies readonly {
  extension: string;
  label: string;
  value: ExportFormat;
}[];

const saveBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

interface ExportMenuProps {
  audioSrc: string | undefined;
  meetingId: number;
  meetingTitle: string;
}

const useMeetingExport = (meetingId: number, meetingTitle: string) => {
  const [exporting, setExporting] = useState(false);
  const exportMeeting = useMeetingStore((state) => state.exportMeeting);
  const run = async (save: () => Promise<void>) => {
    setExporting(true);
    try {
      await save();
    } catch (error) {
      reportFailure("export the meeting", error);
    } finally {
      setExporting(false);
    }
  };
  const exportTranscript = (format: (typeof TRANSCRIPT_FORMATS)[number]) =>
    run(async () => {
      const content = await exportMeeting(meetingId, format.value);
      saveBlob(
        new Blob([content], { type: "text/plain" }),
        `${meetingTitle}.${format.extension}`
      );
    });
  const exportAudio = (src: string) =>
    run(async () => {
      const response = await fetch(src);
      if (!response.ok) {
        throw new Error(`The recording answered ${response.status}`);
      }
      saveBlob(await response.blob(), `${meetingTitle}.wav`);
    });
  return { exportAudio, exportTranscript, exporting };
};

export function ExportMenu({
  audioSrc,
  meetingId,
  meetingTitle,
}: ExportMenuProps) {
  const { exportAudio, exportTranscript, exporting } = useMeetingExport(
    meetingId,
    meetingTitle
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button disabled={exporting} size="md" variant="surface" />}
      >
        <DotIcon name="export" />
        Export
        <DotIcon className="text-e-fg-3" name="chevron-down" size={13} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {TRANSCRIPT_FORMATS.map((format) => (
          <DropdownMenuItem
            key={format.value}
            onClick={() => {
              exportTranscript(format).catch(() => undefined);
            }}
          >
            {format.label}
          </DropdownMenuItem>
        ))}
        {audioSrc ? (
          <DropdownMenuItem
            onClick={() => {
              exportAudio(audioSrc).catch(() => undefined);
            }}
          >
            Audio (WAV)
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
