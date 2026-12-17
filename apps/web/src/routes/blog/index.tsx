import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { DotIcon } from "@/components/ui/dot-icon";
import { type BlogPost, blogPosts } from "@/data/blog-posts";
import { formatPostDate } from "@/features/blog/parse-content";

export const Route = createFileRoute("/blog/")({
  component: BlogIndexPage,
  head: () => ({
    meta: [
      {
        title: "Blog — Offline Speech-to-Text Guides, Tips & News | Echo",
      },
      {
        content:
          "Guides, comparisons, and tips on private offline voice dictation, Whisper AI models, and privacy-first speech recognition — from the Echo team.",
        name: "description",
      },
      {
        content: "Blog — Offline Speech-to-Text Guides & News | Echo",
        property: "og:title",
      },
      {
        content:
          "Guides, comparisons, and tips on private offline voice dictation, Whisper AI models, and privacy-first speech recognition — from the Echo team.",
        property: "og:description",
      },
    ],
  }),
});

function PostCard({ post }: { post: BlogPost }) {
  return (
    <li>
      <Link
        className="group flex h-full flex-col gap-4 rounded-[32px] bg-surface p-7 shadow-card transition-colors hover:bg-surface-hi"
        params={{ slug: post.slug }}
        to="/blog/$slug"
      >
        <div className="flex items-center justify-between gap-4 font-medium font-mono text-[11px] text-fg-3 uppercase tracking-[0.6px]">
          <span>{post.category}</span>
          <span>{post.readingTime}</span>
        </div>
        <h2 className="font-semibold text-[20px] text-fg-1 leading-[1.3] tracking-[-0.2px]">
          {post.title}
        </h2>
        <p className="flex-1 text-[15px] text-fg-2 leading-[1.6]">
          {post.description}
        </p>
        <div className="flex items-center justify-between gap-4 pt-2 text-[13px]">
          <time className="text-fg-3" dateTime={post.publishedAt}>
            {formatPostDate(post.publishedAt)}
          </time>
          <span className="flex items-center gap-1.5 font-medium text-fg-2 transition-colors group-hover:text-fg-1">
            Read
            <DotIcon className="size-3.5" glyph="chevron-right" />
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
        <p className="mt-16 text-[16px] text-fg-2">No posts yet.</p>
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
