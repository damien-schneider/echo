import { DotIcon } from "@/components/ui/dot-icon";
import { getNormalizedOsPlatform } from "@/lib/os";

/** Recessed well inviting a drop; the window-wide drop handler does the work. */
export function DropZone() {
  const isMac = getNormalizedOsPlatform() === "mac";
  return (
    <div className="px-6">
      <div className="flex h-[168px] flex-col items-center justify-center gap-2.5 rounded-[22px] bg-e-fill-1 px-6 text-center shadow-[inset_0_1px_2px_var(--e-inset-1)]">
        <DotIcon className="text-e-fg-1" name="waveform" size={22} />
        <p className="font-medium text-[15px] text-e-fg-1">
          Drop audio or video to transcribe
        </p>
        <p className="text-[12.5px] text-e-fg-3">
          {isMac
            ? "Anywhere in this window · the Dock icon takes files too"
            : "Anywhere in this window"}
        </p>
      </div>
    </div>
  );
}
