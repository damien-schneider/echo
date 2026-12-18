import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { Link } from "@tanstack/react-router";
import { AppleIcon } from "@/components/icons/apple-icon";
import { GithubIcon } from "@/components/icons/github-icon";
import { DemoToggle, demoAttributes } from "@/components/motion/demo-toggle";
import { useStage } from "@/components/motion/use-stage";
import { StarCount } from "@/components/site/star-count";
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
        <AppleIcon className="size-[19px]" />
        Download for Mac
      </ButtonLink>
      <ButtonLink
        href={githubRepoUrl}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        variant="surface"
      >
        <GithubIcon className="size-[19px]" />
        View on GitHub
        <StarCount className="text-[12.5px]" />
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
      className="relative overflow-hidden lg:h-[1180px]"
      ref={stage.ref}
      {...demoAttributes(stage)}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-260px] left-1/2 h-[900px] w-[1100px] -translate-x-1/2 bg-[radial-gradient(ellipse_341px_279px_at_50%_30%,var(--e-haze-1)_0%,var(--e-haze-1)_45%,var(--e-haze-0)_100%)]"
      />
      <HeroIsland step={stage.id} words={words} />
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-11 px-5 pt-32 sm:px-10 sm:pt-40 lg:px-40 lg:pt-[196px]">
        <h1
          className="text-balance font-dot font-extrabold text-[34px] text-e-fg-1 leading-[1.15] sm:text-[48px] xl:text-[62px]"
          id="hero-title"
        >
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
      <div className="relative mx-auto mt-11 h-[300px] max-w-[1120px] px-5 sm:h-[360px] sm:px-10 lg:h-auto lg:px-5">
        <HeroMailWindow
          island={<HeroWindowIsland step={stage.id} words={words} />}
          step={stage.id}
        />
        <DemoToggle
          className="absolute top-2 right-7 sm:right-12 lg:right-7"
          stage={stage}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] bg-linear-to-b from-e-bg-0 to-e-bg"
      />
    </section>
  );
}
