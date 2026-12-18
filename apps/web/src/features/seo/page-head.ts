import { SITE_URL } from "@/lib/site-links";

interface PageHeadOptions {
  description: string;
  noIndex?: boolean;
  path: `/${string}`;
  title: string;
}

/** Title, description, canonical and share tags for one page; every route calls it. */
export function pageHead({
  description,
  noIndex = false,
  path,
  title,
}: PageHeadOptions) {
  const url = path === "/" ? SITE_URL : `${SITE_URL}${path}`;
  return {
    links: [{ href: url, rel: "canonical" }],
    meta: [
      { title },
      { content: description, name: "description" },
      { content: title, property: "og:title" },
      { content: description, property: "og:description" },
      { content: url, property: "og:url" },
      { content: title, name: "twitter:title" },
      { content: description, name: "twitter:description" },
      ...(noIndex ? [{ content: "noindex, follow", name: "robots" }] : []),
    ],
  };
}
