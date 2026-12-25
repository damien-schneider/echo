import {
  exitCopyFrame,
  parseCssDurationMs,
} from "@/features/cross-fade/exit-copy-frame";

/** Marks a copy; app.css freezes its parts so they don't replay their own entrances. */
export const EXIT_COPY_ATTRIBUTE = "data-exit-copy";

const exitMotion = () => {
  const tokens = getComputedStyle(document.documentElement);
  return {
    duration: parseCssDurationMs(tokens.getPropertyValue("--e-dur-2")),
    // Drops fast while the new page rises, so the two texts overlap only briefly.
    easing: tokens.getPropertyValue("--e-ease-out").trim() || "ease-out",
  };
};

/** A still, unreachable copy: no ids or names to collide with the live page, no media to load. */
const stillCopyOf = (page: HTMLElement) => {
  const copy = page.cloneNode(true);
  if (!(copy instanceof HTMLElement)) {
    return null;
  }
  for (const part of copy.querySelectorAll(
    `audio, video, iframe, [${EXIT_COPY_ATTRIBUTE}]`
  )) {
    part.remove();
  }
  for (const part of copy.querySelectorAll("[id], [name]")) {
    // SVG ids stay: the copy's gradients point at its own defs.
    if (part instanceof HTMLElement) {
      part.removeAttribute("id");
      part.removeAttribute("name");
    }
  }
  return copy;
};

const placeCopy = (copy: HTMLElement, page: DOMRect, layer: HTMLElement) => {
  const box = layer.getBoundingClientRect();
  const frame = exitCopyFrame({
    layer: box,
    page,
    viewportBottom: window.innerHeight,
  });
  const holder = document.createElement("div");
  holder.setAttribute(EXIT_COPY_ATTRIBUTE, "");
  holder.setAttribute("aria-hidden", "true");
  holder.inert = true;
  holder.className = "pointer-events-none absolute overflow-clip";
  Object.assign(holder.style, {
    height: `${frame.height}px`,
    left: `${frame.x}px`,
    top: `${frame.y}px`,
    width: `${frame.width}px`,
  });
  holder.append(copy);
  layer.append(holder);
  return holder;
};

/** Runs while React removes `page`, still laid out: a copy fades out where it was, so a swap cross-fades. */
export const leaveExitCopy = (page: HTMLElement, layer: HTMLElement) => {
  const { duration, easing } = exitMotion();
  const box = page.getBoundingClientRect();
  if (duration === 0 || box.height === 0) {
    return;
  }
  // After the commit and the scroll reset, before the next paint.
  requestAnimationFrame(() => {
    // Still attached: React only re-ran the ref (Strict Mode), nothing left.
    const copy = page.isConnected ? null : stillCopyOf(page);
    if (!(copy && layer.isConnected)) {
      return;
    }
    const holder = placeCopy(copy, box, layer);
    const fade = holder.animate(
      { opacity: [1, 0] },
      { duration, easing, fill: "forwards" }
    );
    fade.addEventListener("finish", () => holder.remove());
    fade.addEventListener("cancel", () => holder.remove());
  });
};
