import { Link } from "@tanstack/react-router";
import { AppleIcon } from "@/components/icons/apple-icon";
import { GithubIcon } from "@/components/icons/github-icon";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { HeroIsland } from "@/features/home/hero/hero-island";
import { HeroMailWindow } from "@/features/home/hero/hero-mail-window";
import { HeroVoice } from "@/features/home/hero/hero-voice";
import { useGithubData } from "@/hooks/use-github-data";
import { githubRepoUrl } from "@/lib/site-links";

function HeroActions() {
  const { stars } = useGithubData();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <LumenButtonLink
        render={<Link hash="download" to="/" />}
        size="lg"
        tone="primary"
      >
        <AppleIcon className="size-[19px]" />
        Download for Mac
      </LumenButtonLink>
      <LumenButtonLink
        href={githubRepoUrl}
        rel="noopener noreferrer"
        size="lg"
        target="_blank"
        tone="raised"
      >
        <GithubIcon className="size-[19px]" />
        View on GitHub
        {stars !== null && (
          <span className="font-medium font-mono text-[12.5px] text-fg-3">
            <span aria-hidden="true">★ </span>
            {stars}
            <span className="sr-only"> stars</span>
          </span>
        )}
      </LumenButtonLink>
    </div>
  );
}

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden lg:h-[1180px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-260px] left-1/2 h-[900px] w-[1100px] -translate-x-1/2 bg-[radial-gradient(ellipse_341px_279px_at_50%_30%,var(--e-haze-1)_0%,var(--e-haze-1)_45%,var(--e-haze-0)_100%)]"
      />
      <HeroIsland />
      <div className="relative mx-auto flex max-w-[1440px] flex-col gap-11 px-5 pt-32 sm:px-10 sm:pt-40 lg:px-40 lg:pt-[196px]">
        <h1
          className="font-dot font-extrabold text-[34px] text-fg-1 leading-[1.15] sm:text-[48px] xl:text-[62px]"
          id="hero-title"
        >
          <span className="block">Speak into any app</span>
          <span className="block text-fg-3">Nothing leaves your computer</span>
        </h1>
        <HeroActions />
      </div>
      <div className="relative mt-10 lg:mt-[61px]">
        <HeroVoice />
      </div>
      <div className="relative mx-auto mt-11 h-[300px] max-w-[1120px] px-5 sm:h-[360px] sm:px-10 lg:h-auto lg:px-5">
        <HeroMailWindow />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[140px] bg-linear-to-b from-page-0 to-page"
      />
    </section>
  );
}
