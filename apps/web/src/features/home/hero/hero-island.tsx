import {
  Island,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";

const liveTranscript =
  "the notes from Thursday, let's move the launch to Monday at ten so Northwind can join";

export function HeroIsland() {
  return (
    <div
      aria-label="Echo's island, showing your words live as you dictate"
      className="absolute top-0 left-1/2 z-50 hidden origin-top -translate-x-1/2 scale-75 min-[1180px]:block min-[1400px]:scale-100"
      role="img"
    >
      <Island className="h-[112px] w-[560px]" size="lg">
        <span className="absolute inset-x-[60px] bottom-0 h-14 bg-[radial-gradient(ellipse_50%_100%_at_50%_100%,var(--e-haze-2),var(--e-haze-0))]" />
        <IslandButton
          className="absolute top-3 left-3"
          glyph="close"
          tone="raised"
        />
        <IslandButton
          className="absolute top-3 right-3"
          glyph="check"
          tone="primary"
        />
        <span className="absolute inset-x-5 top-[50px] flex h-10 items-center justify-end overflow-hidden">
          <span className="whitespace-nowrap text-[19px] text-fg-1 tracking-[-0.2px]">
            {liveTranscript}
          </span>
          <span className="absolute inset-y-0 left-0 w-[260px] bg-linear-to-r from-15% from-island to-transparent" />
        </span>
        <IslandLevelLine className="w-[300px]" />
      </Island>
    </div>
  );
}
