import { DotIcon } from "@echo/ui/dot-icon";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { linkCardCtaRecipe, linkCardRecipe } from "@/components/ui/interactive";
import { type BlogPost, blogPosts } from "@/data/blog-posts";
import { formatPostDate } from "@/features/blog/parse-content";
import { pageHead } from "@/features/seo/page-head";

export const Route = createFileRoute("/blog/")({
  component: BlogIndexPage,
  head: () =>
    pageHead({
      description:
        "Guides and comparisons on private dictation, local Whisper models and meeting transcription, from the Echo team.",
      path: "/blog",
      title: "Blog · Echo",
    }),
});

function PostCard({ post }: { post: BlogPost }) {
  return (
    <li>
      <Link
        className={linkCardRecipe}
        params={{ slug: post.slug }}
        to="/blog/$slug"
      >
        <div className="type-eyebrow flex items-center justify-between gap-4 text-e-fg-3">
          <span>{post.category}</span>
          <span>{post.readingTime}</span>
        </div>
        <h2 className="type-heading text-e-fg-1 leading-[1.3]">{post.title}</h2>
        <p className="type-copy-sm flex-1 text-e-fg-2 leading-[1.6]">
          {post.description}
        </p>
        <div className="type-label flex items-center justify-between gap-4 pt-2">
          <time className="text-e-fg-3" dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
          <span className={linkCardCtaRecipe}>
            Read
            <DotIcon name="chevron-right" size={14} />
          </span>
        </div>
      </Link>
    </li>
  );
}

function BlogIndexPage() {
  return (
    <PageShell
      lead="Guides, comparisons and deep dives on offline speech recognition, choosing a model and keeping your voice on your own computer."
      meta="Blog"
      muted="and local AI"
      title="Privacy, voice"
    >
      {blogPosts.length === 0 ? (
        <p className="type-copy mt-16 text-e-fg-2 leading-normal">
          No posts yet.
        </p>
      ) : (
        <ul className="mt-16 grid gap-4 md:grid-cols-2 lg:mt-20">
          {blogPosts.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </ul>
      )}
      <DownloadCta
        className="mt-24 lg:mt-32"
        title="Ready to try private dictation?"
      />
    </PageShell>
  );
}
