import { Button } from "@ctrl-ui/react/ui/button";
import { Dialog, DialogTitle, DialogTrigger } from "@ctrl-ui/react/ui/dialog";
import { DotIcon } from "@echo/ui/dot-icon";
import { getVersion } from "@tauri-apps/api/app";
import { listen } from "@tauri-apps/api/event";
import { type ReactElement, useEffect, useState } from "react";
import EchoLogo from "@/components/icons/echo-logo";
import { UpdateStatusLine } from "@/components/settings/about/update-status-line";
import { InfoRow } from "@/features/settings/setting-row";
import { DialogSurface } from "@/features/shell/dialog-surface";
import { tellOnFailure } from "@/lib/async/report-failure";
import { openPageLink } from "@/lib/open-page-link";
import { thisDevice } from "@/lib/os";
import { listenCancellable } from "@/lib/tauri-listener";

const SOURCE_URL = "https://github.com/damien-schneider/echo";
const SPONSOR_URL = "https://github.com/sponsors/damien-schneider";

const openLink = (url: string) => () =>
  tellOnFailure(() => openPageLink(url), "open the link");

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
  <ul className="flex flex-col px-4.5 pb-7">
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
  </ul>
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
          <p className="type-row-desc text-e-fg-3">
            {version ? `Version ${version}` : "Version …"}
          </p>
          <UpdateStatusLine />
        </div>
        <AboutRows />
      </DialogSurface>
    </Dialog>
  );
};
