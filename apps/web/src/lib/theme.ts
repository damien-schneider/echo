const themeStorageKey = "echo-theme";

// Runs before paint so the stored or system theme never flashes.
export const themeInitScript = `(()=>{try{const r=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),a=()=>{const s=localStorage.getItem("${themeStorageKey}");r.classList.toggle("dark",s?s==="dark":m.matches)};a();m.addEventListener("change",a)}catch{}})()`;

export function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ["class"],
    attributes: true,
  });
  return () => observer.disconnect();
}

export function isDarkTheme() {
  return document.documentElement.classList.contains("dark");
}

export function setDarkTheme(dark: boolean) {
  localStorage.setItem(themeStorageKey, dark ? "dark" : "light");
  document.documentElement.classList.toggle("dark", dark);
}

// The whole page cross-fades between themes instead of every colour snapping at once.
export function switchTheme(dark: boolean) {
  const prefersStill = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  if (prefersStill || !("startViewTransition" in document)) {
    setDarkTheme(dark);
    return;
  }
  document.startViewTransition(() => setDarkTheme(dark));
}
