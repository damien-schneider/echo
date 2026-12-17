import { useId } from "react";
import { voiceDotLayers } from "@/features/home/hero/voice-dot-paths";

const dotLayers = [
  { className: "stroke-lit opacity-[0.016]", d: voiceDotLayers.offFar },
  { className: "stroke-lit opacity-[0.035]", d: voiceDotLayers.offMid },
  { className: "stroke-lit opacity-[0.063]", d: voiceDotLayers.off },
  { className: "stroke-edge", d: voiceDotLayers.axis },
  { className: "stroke-lit opacity-[0.169]", d: voiceDotLayers.level0 },
  { className: "stroke-lit opacity-[0.322]", d: voiceDotLayers.level1 },
  { className: "stroke-lit opacity-[0.549]", d: voiceDotLayers.level2 },
  {
    className:
      "stroke-lit opacity-[0.82] drop-shadow-[0_0_4px_var(--e-glow-2)]",
    d: voiceDotLayers.level3,
  },
  {
    className: "stroke-lit drop-shadow-[0_0_6px_var(--e-glow-3)]",
    d: voiceDotLayers.level4,
  },
] as const;

// A dot-matrix voice print that ends at the "now" line, where words appear.
export function HeroVoice() {
  const bloomId = useId();
  const nowId = useId();
  return (
    <svg
      aria-hidden="true"
      className="h-[220px] w-full sm:h-[280px] lg:h-[320px]"
      preserveAspectRatio="xMaxYMid slice"
      viewBox="0 0 1440 320"
    >
      <defs>
        <radialGradient id={bloomId}>
          <stop className="[stop-color:var(--e-haze-1)]" offset="0" />
          <stop className="[stop-color:var(--e-haze-0)]" offset="1" />
        </radialGradient>
        <linearGradient id={nowId} x1="0" x2="0" y1="0" y2="1">
          <stop className="[stop-color:var(--e-haze-0)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="0.5" />
          <stop className="[stop-color:var(--e-haze-0)]" offset="1" />
        </linearGradient>
      </defs>
      <ellipse cx="810" cy="160" fill={`url(#${bloomId})`} rx="550" ry="200" />
      {dotLayers.map((layer) => (
        <path
          className={layer.className}
          d={layer.d}
          fill="none"
          key={layer.d.slice(0, 24)}
          strokeLinecap="round"
          strokeWidth="4.6"
        />
      ))}
      <rect
        className="drop-shadow-[0_0_7px_var(--e-glow-3)]"
        fill={`url(#${nowId})`}
        height="320"
        width="2"
        x="1099"
      />
    </svg>
  );
}
