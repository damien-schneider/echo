import { preloadFontUrls } from "@echo/ui/fonts";
import { EchoSkin } from "@echo/ui/skin";
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { NotFoundPage } from "@/components/site/not-found-page";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import {
  schemaOrg,
  siteDescription,
  siteTitle,
} from "@/features/seo/site-meta";
import { openGraphImageUrl } from "@/lib/site-links";
import { themeInitScript } from "@/lib/theme";
import appCss from "@/styles.css?url";

// Canonical and og:url come from each route's pageHead; the root only sets what every page shares.
export const Route = createRootRoute({
  head: () => ({
    links: [
      { href: appCss, rel: "stylesheet" },
      { href: "/manifest.json", rel: "manifest" },
      ...preloadFontUrls.map((href) => ({
        as: "font",
        crossOrigin: "anonymous" as const,
        href,
        rel: "preload",
        type: "font/woff2",
      })),
    ],
    meta: [
      { charSet: "utf-8" },
      { content: "width=device-width, initial-scale=1", name: "viewport" },
      { title: siteTitle },
      { content: siteDescription, name: "description" },
      { content: "Echo", property: "og:site_name" },
      { content: openGraphImageUrl, property: "og:image" },
      { content: "1200", property: "og:image:width" },
      { content: "630", property: "og:image:height" },
      { content: "website", property: "og:type" },
      { content: "summary_large_image", name: "twitter:card" },
      { content: openGraphImageUrl, name: "twitter:image" },
    ],
    scripts: [
      { children: themeInitScript },
      { children: schemaOrg, type: "application/ld+json" },
    ],
  }),
  notFoundComponent: NotFoundPage,
  shellComponent: RootDocument,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html data-skin="echo" lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-e-bg font-sans text-e-fg-1">
        <EchoSkin>
          <a
            className="sr-only z-50 rounded-full bg-e-lit px-4 py-2 text-e-on-lit focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            href="#main"
          >
            Skip to content
          </a>
          <div className="relative">
            <SiteHeader />
            <main id="main">{children}</main>
            <SiteFooter />
          </div>
        </EchoSkin>
        <Scripts />
      </body>
    </html>
  );
}
