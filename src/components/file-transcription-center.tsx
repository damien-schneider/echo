import { Button } from "@ctrl-ui/react/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@ctrl-ui/react/ui/popover";
import {
  ChatTextIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  ClockIcon,
  FileAudioIcon,
  TrashIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { TranscriptionProgress } from "@/features/file-transcription/transcription-progress";
import { cn } from "@/lib/utils";
import { useFileTranscriptionStore } from "@/stores/file-transcription-store";
export function FileTranscriptionCenter() {
  const [open, setOpen] = useState(false);
  const transcriptions = useFileTranscriptionStore((s) => s.items);
  const removeTranscription = useFileTranscriptionStore((s) => s.removeItem);
  const clearCompleted = useFileTranscriptionStore((s) => s.clearCompleted);
  const processingCount = transcriptions.filter(
    (t) => t.status !== "complete" && t.status !== "error"
  ).length;
  const hasItems = transcriptions.length > 0;
  const hasCompleted = transcriptions.some(
    (t) => t.status === "complete" || t.status === "error"
  );
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "extracting":
        return (
          <FileAudioIcon className="h-4 w-4 animate-pulse text-orange-500" />
        );
      case "transcribing":
        return <ChatTextIcon className="h-4 w-4 animate-pulse text-blue-500" />;
      case "processing":
        return (
          <CircleNotchIcon className="h-4 w-4 animate-spin text-blue-500" />
        );
      case "complete":
        return <CheckCircleIcon className="h-4 w-4 text-green-500" />;
      case "error":
        return <WarningCircleIcon className="h-4 w-4 text-destructive" />;
      default:
        return <ClockIcon className="h-4 w-4 text-muted-foreground" />;
    }
  };
  const formatTimestamp = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60_000);
    if (diffMins < 1) {
      return "Just now";
    }
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    return date.toLocaleDateString();
  };
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-label="File transcriptions"
            className="relative"
            iconOnly
            size="sm"
            variant="ghost"
          />
        }
      >
        <DotIcon name="waveform" size={15} />
        {processingCount > 0 && (
          <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-e-lit font-semibold text-[10px] text-e-on-lit">
            {processingCount}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="file-transcriptions-popover w-96"
        padding="none"
        side="bottom"
      >
        <div className="flex items-center justify-between border-foreground/10 border-b p-(--file-transcriptions-inset)">
          <h3 className="font-semibold text-sm">File transcriptions</h3>
          {hasCompleted && (
            <Button onClick={() => clearCompleted()} size="xs" variant="ghost">
              <TrashIcon className="mr-1 h-3 w-3" />
              Clear completed
            </Button>
          )}
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {!hasItems && (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
              <DotIcon className="text-e-fg-3" name="waveform" size={32} />
              <p className="text-muted-foreground text-sm">
                No file transcriptions yet
              </p>
              <p className="text-muted-foreground text-xs">
                Drop audio or video files to transcribe
              </p>
            </div>
          )}

          {transcriptions.map((item) => (
            <div
              className={cn(
                "border-foreground/5 border-b p-(--file-transcriptions-inset) transition-colors hover:bg-foreground/5",
                item.status === "error" && "bg-destructive/5"
              )}
              key={item.id}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{getStatusIcon(item.status)}</div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-medium text-sm">
                      {item.fileName}
                    </p>
                    <Button
                      aria-label={`Dismiss ${item.fileName}`}
                      iconOnly
                      onClick={() => removeTranscription(item.id)}
                      size="xs"
                      variant="ghost"
                    >
                      <XIcon className="h-3 w-3" />
                    </Button>
                  </div>

                  <p className="text-muted-foreground text-xs">
                    {item.message}
                  </p>

                  {(item.status === "extracting" ||
                    item.status === "transcribing" ||
                    item.status === "processing") && (
                    <TranscriptionProgress
                      className="mt-2"
                      message={item.message}
                      progress={item.progress}
                    />
                  )}

                  {item.error && (
                    <div className="mt-1 rounded bg-destructive/10 px-2 py-1">
                      <p className="text-destructive text-xs">{item.error}</p>
                    </div>
                  )}

                  <p className="mt-1 text-muted-foreground/70 text-xs">
                    {formatTimestamp(item.timestamp)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
