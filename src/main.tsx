import { TooltipProvider } from "@ctrl-ui/react/ui/tooltip";
import { EchoSkin } from "@echo/ui/skin";
import React from "react";
import ReactDOM from "react-dom/client";
import { RefletFeedback } from "reflet-sdk/feedback";
import App from "@/app";
import { ThemeProvider } from "@/providers/theme-provider";

const REFLET_PUBLIC_KEY = import.meta.env.VITE_REFLET_PUBLIC_KEY;

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing root element");
}
ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <EchoSkin>
      <ThemeProvider>
        {/* One provider: moving between icon buttons shows the next tooltip at once. */}
        <TooltipProvider>
          <App />
        </TooltipProvider>
        <RefletFeedback
          devtools={false}
          enabled={Boolean(REFLET_PUBLIC_KEY)}
          publicKey={REFLET_PUBLIC_KEY}
        />
      </ThemeProvider>
    </EchoSkin>
  </React.StrictMode>
);
