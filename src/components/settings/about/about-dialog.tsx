import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@ctrl-ui/react/ui/dialog";
import { ArrowSquareOutIcon, HeartIcon, InfoIcon } from "@phosphor-icons/react";
import { getVersion } from "@tauri-apps/api/app";
import { openUrl } from "@tauri-apps/plugin-opener";
import type React from "react";
import { useEffect, useState } from "react";
import GithubIcon from "@/components/icons/github-icon";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";

interface AboutDialogProps {
  trigger: React.ReactElement;
}
export const AboutDialog: React.FC<AboutDialogProps> = ({ trigger }) => {
  const [version, setVersion] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const fetchVersion = async () => {
      try {
        const appVersion = await getVersion();
        setVersion(appVersion);
      } catch (error) {
        console.error("Failed to get app version:", error);
        setVersion("0.0.0");
      }
    };
    if (open) {
      fetchVersion();
    }
  }, [open]);
  const handleOpenGitHub = async () => {
    try {
      await openUrl("https://github.com/damien-schneider/echo");
    } catch (error) {
      console.error("Failed to open GitHub:", error);
    }
  };
  const handleDonate = async () => {
    try {
      await openUrl("https://github.com/sponsors/damien-schneider");
    } catch (error) {
      console.error("Failed to open donate link:", error);
    }
  };
  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto [--dialog-nest-radius:var(--radius-group)]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <InfoIcon className="h-5 w-5" />
            About Echo
          </DialogTitle>
          <DialogDescription>
            Version {version} - Local speech-to-text application
          </DialogDescription>
        </DialogHeader>

        <DialogBody>
          <SettingsSection title="About">
            <SettingRow description="Current version of Echo" title="Version">
              <span className="font-mono text-sm">v{version}</span>
            </SettingRow>

            <SettingRow
              description="View source code and contribute"
              title="Source Code"
            >
              <Button
                className="gap-2"
                onClick={handleOpenGitHub}
                size="sm"
                variant="surface"
              >
                <GithubIcon className="h-4 w-4" />
                GitHub
                <ArrowSquareOutIcon className="h-3 w-3" />
              </Button>
            </SettingRow>

            <SettingRow
              description="Help us continue building Echo"
              title="Support Development"
            >
              <Button
                className="gap-2"
                onClick={handleDonate}
                size="sm"
                tone="primary"
                variant="solid"
              >
                <HeartIcon className="h-4 w-4" />
                Donate
              </Button>
            </SettingRow>

            <SettingRow
              description="Speech-to-text inference library running Whisper and other models on ggml"
              layout="stacked"
              title="Powered by transcribe.cpp"
            >
              <p className="text-muted-foreground text-xs">
                Echo uses transcribe.cpp for fast, local speech-to-text
                processing. Thanks to the transcribe.cpp, whisper.cpp and ggml
                contributors.
              </p>
            </SettingRow>
          </SettingsSection>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
};
