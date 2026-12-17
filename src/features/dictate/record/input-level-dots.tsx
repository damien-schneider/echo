import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { z } from "zod";
import {
  pushInputLevel,
  restingInputLevels,
} from "@/features/dictate/record/input-level";
import { voiceLevel } from "@/features/overlay-controls/recording-overlay-state";
import { listenCancellable } from "@/lib/tauri-listener";

const MicLevelsSchema = z.array(z.number());
const DOT = 4;
const PITCH = 7;
const HEIGHT = 14;
const SPOKEN = 0.05;

const useInputLevels = () => {
  const [levels, setLevels] = useState(restingInputLevels);
  useEffect(
    () =>
      listenCancellable(() =>
        listen("mic-level", (event) => {
          const parsed = MicLevelsSchema.safeParse(event.payload);
          if (parsed.success) {
            setLevels((current) =>
              pushInputLevel(current, voiceLevel(parsed.data))
            );
          }
        })
      ),
    []
  );
  return levels;
};

/** Live microphone level: dots grow and light while you speak. */
export function InputLevelDots() {
  const levels = useInputLevels();
  return (
    <svg
      aria-hidden="true"
      className="shrink-0"
      height={HEIGHT}
      width={levels.length * PITCH - (PITCH - DOT)}
    >
      {levels.map(({ id, level }, index) => {
        const spoken = level > SPOKEN;
        const height = spoken ? Math.max(6, level * HEIGHT) : DOT;
        return (
          <rect
            className={spoken ? "fill-e-lit" : "fill-e-fill-3"}
            height={height}
            key={id}
            rx={DOT / 2}
            width={DOT}
            x={index * PITCH}
            y={(HEIGHT - height) / 2}
          />
        );
      })}
    </svg>
  );
}
