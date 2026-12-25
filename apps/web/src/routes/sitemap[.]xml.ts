import { createFileRoute } from "@tanstack/react-router";
import { buildSitemap } from "@/features/seo/sitemap";
import { SITE_URL } from "@/lib/site-links";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () =>
        new Response(buildSitemap(SITE_URL), {
          headers: { "Content-Type": "application/xml; charset=utf-8" },
        }),
    },
  },
});
