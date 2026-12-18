import { cn } from "@ctrl-ui/react/lib/cn";
import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Link } from "@tanstack/react-router";
import { AppleIcon } from "@/components/icons/apple-icon";
import { GithubIcon } from "@/components/icons/github-icon";
import { DemoToggle, demoAttributes } from "@/components/motion/demo-toggle";
import { useStage } from "@/components/motion/use-stage";
import { StarCount } from "@/components/site/star-count";
import { pageTopClass, siteColumnClass } from "@/components/ui/section-heading";
import {
  HeroIsland,
  HeroWindowIsland,
  useHeardWords,
} from "@/features/home/hero/hero-island";
import { HeroMailWindow } from "@/features/home/hero/hero-mail-window";
import {
  type HeroStep,
  heroSteps,
  isIslandOpen,
} from "@/features/home/hero/hero-script";
import { HeroVoice } from "@/features/home/hero/hero-voice";
import { githubRepoUrl } from "@/lib/site-links";

function HeroActions() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ButtonLink
        render={<Link hash="download" to="/" />}
        size="lg"
        variant="solid"
      >
        <AppleIcon className="size-(--cui-button-icon)" />
        Download for Mac
      </ButtonLink>
      <ButtonLink
        href={githubRepoUrl}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        variant="surface"
      >
        <GithubIcon className="size-(--cui-button-icon)" />
        View on GitHub
        <StarCount className="type-mono" />
      </ButtonLink>
    </div>
  );
}

export function HeroSection() {
  const stage = useStage<HeroStep, HTMLElement>(heroSteps);
  const words = useHeardWords({ isPlaying: stage.isPlaying, step: stage.id });
  return (
    <section
      aria-labelledby="hero-title"
      className="@container relative overflow-x-clip"
      ref={stage.ref}
      {...demoAttributes(stage)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-260px] left-1/2 h-[900px] w-[1100px] -translate-x-1/2 bg-[radial-gradient(ellipse_341px_279px_at_50%_30%,var(--e-haze-1)_0%,var(--e-haze-1)_45%,var(--e-haze-0)_100%)]"
      />
      <HeroIsland step={stage.id} words={words} />
      <div
        className={cn(
          siteColumnClass,
          pageTopClass,
          "relative flex flex-col gap-11"
        )}
      >
        <h1 className="type-hero text-balance text-e-fg-1" id="hero-title">
          <span className="block">Speak into any app</span>
          <span className="block text-e-fg-3">
            Nothing leaves your computer
          </span>
        </h1>
        <HeroActions />
      </div>
      <div className="relative mt-10 lg:mt-[61px]">
        <HeroVoice isQuiet={!isIslandOpen(stage.id)} />
      </div>
      <div className={cn(siteColumnClass, "mt-11")}>
        <div className="relative">
          <HeroMailWindow
            island={<HeroWindowIsland step={stage.id} words={words} />}
            step={stage.id}
          />
          <DemoToggle stage={stage} />
        </div>
      </div>
    </section>
  );
}
