import { getCurrentWindow } from "@tauri-apps/api/window";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@/app.css";
import EchoLogo from "@/components/icons/echo-logo";
import { Spinner } from "@/components/ui/spinner";
import { ThemeProvider } from "@/providers/theme-provider";

function Splashscreen() {
  useEffect(() => {
    const showWindow = async () => {
      try {
        const appWindow = getCurrentWindow();
        await appWindow.show();
      } catch (err) {
        console.error("Failed to show splash screen:", err);
      }
    };
    showWindow();
  }, []);

  return (
    <div
      className="flex h-42 w-72 items-center justify-center gap-3 overflow-hidden bg-transparent text-e-fg-3"
      data-tauri-drag-region
    >
      <Spinner size={24} />
      <EchoLogo className="w-32 text-e-fg-1" variant="full" />
      <p className="sr-only">Starting Echo…</p>
    </div>
  );
}

const container = document.getElementById("splash-root");
if (!container) {
  throw new Error("Splashscreen root element not found");
}

const root = createRoot(container);
root.render(
  <StrictMode>
    <ThemeProvider>
      <Splashscreen />
    </ThemeProvider>
  </StrictMode>
);
