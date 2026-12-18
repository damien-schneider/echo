import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { KeyCombo } from "@echo/ui/key-cap";
import { DotHeading, SiteSection } from "@/components/ui/section-heading";
import { whisperLanguageCount } from "@/data/models";
import { defaultShortcuts } from "@/data/shortcuts";

interface Feature {
  glyph: DotGlyphName;
  keys?: readonly string[];
  text: string;
  title: string;
}

const features: readonly Feature[] = [
  {
    glyph: "letters",
    text: "Add names and terms once. Echo spells them right each time you dictate.",
    title: "Fix words",
  },
  {
    glyph: "history",
    text: "Play back, copy or retranscribe any dictation. The list stays on your computer.",
    title: "History",
  },
  {
    glyph: "command",
    text: "With no text field focused, say “Open Safari” or “Create a note called groceries”.",
    title: "Voice commands",
  },
  {
    glyph: "waveform",
    text: "Drop in an audio file and get the full text, without uploading it.",
    title: "File transcription",
  },
  {
    glyph: "bookmark",
    keys: defaultShortcuts.saveSelection.mac,
    text: "Select text in any app and tap Shift twice to save it for later.",
    title: "Captures",
  },
  {
    glyph: "globe",
    text: "Whisper detects your language and can translate what you say to English.",
    title: `${whisperLanguageCount} languages`,
  },
  {
    glyph: "window",
    text: "Dock the island on any edge of your screen, or hide it until you need it.",
    title: "Any screen edge",
  },
  {
    glyph: "cube",
    text: "Built with Rust and Tauri for macOS, Windows and Linux.",
    title: "Native",
  },
];

export function FeaturesSection() {
  return (
    <SiteSection className="flex flex-col gap-14" labelledBy="features-title">
      <DotHeading
        id="features-title"
        muted="Small things that add up"
        title="The rest of Echo"
      />
      <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <li className="flex flex-col gap-3.5" key={feature.title}>
            <div className="flex h-[26px] items-center justify-between">
              <DotIcon className="text-e-fg-1" name={feature.glyph} size={20} />
              {feature.keys && <KeyCombo keys={feature.keys} />}
            </div>
            <div className="flex flex-col gap-1.5">
              <h3 className="font-semibold text-[16px] text-e-fg-1 tracking-[-0.2px]">
                {feature.title}
              </h3>
              <p className="text-[14px] text-e-fg-2 leading-[1.55]">
                {feature.text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </SiteSection>
  );
}
