import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButtonLink } from "@/components/ui/lumen-button";
import { blogPosts } from "@/data/blog-posts";
import { formatPostDate } from "@/features/blog/parse-content";
import { PostContent } from "@/features/blog/post-content";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPostPage,
  head: ({ params }) => {
    const post = blogPosts.find((p) => p.slug === params.slug);
    if (!post) {
      return { meta: [{ title: "Post Not Found — Echo Blog" }] };
    }
    return {
      meta: [
        { title: `${post.title} — Echo Blog` },
        { content: post.description, name: "description" },
        { content: `${post.title} — Echo Blog`, property: "og:title" },
        { content: post.description, property: "og:description" },
        { content: "article", property: "og:type" },
        {
          content: post.publishedAt,
          property: "article:published_time",
        },
      ],
    };
  },
});

function BackToBlog() {
  return (
    <LumenButtonLink render={<Link to="/blog" />} size="sm" tone="ghost">
      <DotIcon className="size-[13px] rotate-180" glyph="chevron-right" />
      All posts
    </LumenButtonLink>
  );
}

function BlogPostPage() {
  const { slug } = Route.useParams();
  const post = blogPosts.find((entry) => entry.slug === slug);

  if (!post) {
    return (
      <PageShell
        actions={<BackToBlog />}
        lead="The article you’re looking for doesn’t exist."
        meta="Blog"
        title="Post not found"
      />
    );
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
        <p className="mb-10 border-edge border-b pb-6 text-[14px] text-fg-3">
          Published{" "}
          <time dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
        </p>
        <PostContent content={post.content} />
        <ul className="mt-14 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li
              className="rounded-full bg-fill-2 px-3 py-1 font-mono text-[12px] text-fg-2"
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
