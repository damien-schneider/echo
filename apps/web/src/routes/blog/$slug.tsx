import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { blogPosts } from "@/data/blog-posts";
import { formatPostDate } from "@/features/blog/parse-content";
import { PostContent } from "@/features/blog/post-content";
import { pageHead } from "@/features/seo/page-head";

const findPost = (slug: string) =>
  blogPosts.find((entry) => entry.slug === slug);

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPostPage,
  head: ({ params }) => {
    const post = findPost(params.slug);
    if (!post) {
      return {};
    }
    const head = pageHead({
      description: post.description,
      path: `/blog/${post.slug}`,
      title: `${post.title} · Echo blog`,
    });
    return {
      ...head,
      meta: [
        ...head.meta,
        { content: "article", property: "og:type" },
        { content: post.publishedAt, property: "article:published_time" },
      ],
    };
  },
  // A missing slug answers 404 instead of a soft "not found" page.
  loader: ({ params }) => {
    if (!findPost(params.slug)) {
      throw notFound();
    }
  },
});

function BackToBlog() {
  return (
    <ButtonLink
      className="-ms-3"
      render={<Link to="/blog" />}
      size="md"
      variant="ghost"
    >
      <DotIcon className="rotate-180" name="chevron-right" size={13} />
      All posts
    </ButtonLink>
  );
}

function BlogPostPage() {
  const post = findPost(Route.useParams().slug);
  if (!post) {
    return null;
  }
  return (
    <PageShell
      actions={<BackToBlog />}
      compact
      lead={post.description}
      meta={`${post.category} · ${post.readingTime}`}
      title={post.title}
    >
      <article className="mt-14 max-w-[720px] lg:mt-20">
        <p className="type-body-sm mb-10 border-e-edge border-b pb-6 text-e-fg-3">
          Published{" "}
          <time dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
        </p>
        <PostContent content={post.content} />
        <ul className="mt-14 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li
              className="type-mono rounded-full bg-e-fill-2 px-3 py-1 text-e-fg-2"
              key={tag}
            >
              {tag}
            </li>
          ))}
        </ul>
      </article>
      <DownloadCta className="mt-20 max-w-[720px]" />
    </PageShell>
  );
}
