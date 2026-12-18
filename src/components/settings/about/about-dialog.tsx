import { Button } from "@ctrl-ui/react/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@ctrl-ui/react/ui/dialog";
import { getVersion } from "@tauri-apps/api/app";
import { listen } from "@tauri-apps/api/event";
import { openUrl } from "@tauri-apps/plugin-opener";
import { type ReactElement, useEffect, useState } from "react";
import EchoLogo from "@/components/icons/echo-logo";
import { UpdateStatusLine } from "@/components/settings/about/update-status-line";
import { DotIcon } from "@/components/ui/dot-icon";
import { InfoList, InfoRow } from "@/features/settings/setting-row";
import { DialogSurface } from "@/features/shell/dialog-surface";
import { tellOnFailure } from "@/lib/async/report-failure";
import { thisDevice } from "@/lib/os";
import { listenCancellable } from "@/lib/tauri-listener";

const SOURCE_URL = "https://github.com/damien-schneider/echo";
const SPONSOR_URL = "https://github.com/sponsors/damien-schneider";

const openLink = (url: string) => () =>
  tellOnFailure(() => openUrl(url), "open the link");

const useAppVersion = (isOpen: boolean) => {
  const [version, setVersion] = useState<string | null>(null);
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    getVersion()
      .then(setVersion)
      .catch(() => setVersion(null));
  }, [isOpen]);
  return version;
};

const AboutRows = () => (
  <InfoList className="px-6 pb-7">
    <InfoRow
      description="Read it and contribute on GitHub."
      title="Source code"
    >
      <Button onClick={openLink(SOURCE_URL)} size="md" variant="surface">
        <DotIcon name="external" size={15} />
        GitHub
      </Button>
    </InfoRow>
    <InfoRow
      description={`Sponsors keep Echo free and on ${thisDevice()}.`}
      title="Support development"
    >
      <Button onClick={openLink(SPONSOR_URL)} size="md" variant="solid">
        <DotIcon name="star" size={15} />
        Sponsor
      </Button>
    </InfoRow>
    <InfoRow
      description={`Runs Whisper and the other speech models on ${thisDevice()} through ggml.`}
      title="Powered by transcribe.cpp"
    />
  </InfoList>
);

// the tray's "Check for updates…" opens the dialog where the check shows
const useOpenOnTrayCheck = (open: () => void) => {
  useEffect(() => listenCancellable(() => listen("open-about", open)), [open]);
};

export const AboutDialog = ({ trigger }: { trigger: ReactElement }) => {
  const [open, setOpen] = useState(false);
  const version = useAppVersion(open);
  useOpenOnTrayCheck(() => setOpen(true));
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger render={trigger} />
      <DialogSurface>
        <div className="flex flex-col items-center gap-3.5 bg-[radial-gradient(62%_70%_at_42%_-4%,var(--e-haze-1),transparent)] px-7 pt-10 pb-6.5">
          <DialogTitle className="sr-only">About Echo</DialogTitle>
          <EchoLogo
            aria-hidden="true"
            className="h-9 w-[132px] text-e-fg-1"
            variant="full"
          />
          <p className="font-mono text-[11px] text-e-fg-3 uppercase tracking-[0.6px]">
            {version ? `Version ${version}` : "Version …"}
          </p>
          <UpdateStatusLine />
        </div>
        <AboutRows />
      </DialogSurface>
    </Dialog>
  );
};
