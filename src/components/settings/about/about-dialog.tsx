import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@ctrl-ui/react/ui/dialog";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
import EchoLogo from "@/components/icons/echo-logo";
import { UpdateStatusLine } from "@/components/settings/about/update-status-line";
import { DotIcon } from "@/components/ui/dot-icon";
import { thisDevice } from "@/features/general/lib/platform-words";

const SOURCE_URL = "https://github.com/damien-schneider/echo";
const SPONSOR_URL = "https://github.com/sponsors/damien-schneider";

const openLink = (url: string) => () => {
  openUrl(url).catch((error: unknown) =>
    console.error("Failed to open link:", error)
  );
};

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

// Always side by side: the 440px window is narrower than SettingRow's responsive break.
const AboutRow = ({
  children,
  description,
  title,
}: {
  children?: ReactNode;
  description: string;
  title: string;
}) => (
  <Field orientation="horizontal">
    <FieldContent>
      <FieldLabel>{title}</FieldLabel>
      <FieldDescription>{description}</FieldDescription>
    </FieldContent>
    {children}
  </Field>
);

const AboutRows = () => (
  <div className="px-1 pb-7 [--muted-foreground:var(--e-fg-3)]">
    <FieldGroup variant="card">
      <AboutRow
        description="Read it and contribute on GitHub."
        title="Source code"
      >
        <Button onClick={openLink(SOURCE_URL)} size="md" variant="surface">
          <DotIcon name="external" size={15} />
          GitHub
        </Button>
      </AboutRow>
      <AboutRow
        description={`Sponsors keep Echo free and on ${thisDevice()}.`}
        title="Support development"
      >
        <Button onClick={openLink(SPONSOR_URL)} size="md" variant="solid">
          <DotIcon name="star" size={15} />
          Sponsor
        </Button>
      </AboutRow>
      <AboutRow
        description={`Runs Whisper and the other speech models on ${thisDevice()} through ggml.`}
        title="Powered by transcribe.cpp"
      />
    </FieldGroup>
  </div>
);

export const AboutDialog = ({ trigger }: { trigger: ReactElement }) => {
  const [open, setOpen] = useState(false);
  const version = useAppVersion(open);
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger render={trigger} />
      <DialogContent className="w-[440px] max-w-[calc(100vw-2rem)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 rounded-[inherit] bg-[radial-gradient(62%_42%_at_42%_-2%,var(--e-haze-1),transparent)] bg-e-bg-deep"
        />
        <div className="flex flex-col items-center gap-3.5 px-7 pt-10 pb-6.5">
          <DialogTitle className="sr-only">About Echo</DialogTitle>
          <EchoLogo
            aria-hidden="true"
            className="h-9 w-[132px] text-e-fg-1 dark:text-e-fg-1"
            variant="full"
          />
          <p className="font-mono text-[11px] text-e-fg-3 uppercase tracking-[0.6px]">
            {version ? `Version ${version}` : "Version …"}
          </p>
          <UpdateStatusLine />
        </div>
        <AboutRows />
      </DialogContent>
    </Dialog>
  );
};
