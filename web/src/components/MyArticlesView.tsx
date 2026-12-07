import React from "react";
import { ArrowUpRight, Pencil, PenLine } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, CreatorProfile } from "@/types";

interface MyArticlesViewProps {
  creator: CreatorProfile | null;
  posts: ArticlePost[];
  onOpenPost: (postId: number) => void;
  onEditPost: (post: ArticlePost) => void;
  onWriteNew: () => void;
  onEditProfile: () => void;
  onOpenPublicProfile: (handle: string) => void;
}

export const MyArticlesView: React.FC<MyArticlesViewProps> = ({
  creator,
  posts,
  onOpenPost,
  onEditPost,
  onWriteNew,
  onEditProfile,
  onOpenPublicProfile,
}) => {
  const totalEarned = posts.reduce((sum, p) => sum + (p.totalEarnedUgnot || 0), 0);
  const totalCollected = posts.reduce((sum, p) => sum + (p.mintedCount || 0), 0);

  return (
    <div className="mx-auto max-w-5xl pb-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
            My Articles
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {creator
              ? `Published under @${creator.handle} · ${posts.length} ${posts.length === 1 ? "article" : "articles"} · ${totalCollected} collected · ${formatGnot(totalEarned)} earned`
              : `${posts.length} ${posts.length === 1 ? "article" : "articles"} published from this wallet`}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {creator ? (
            <button
              type="button"
              onClick={() => onOpenPublicProfile(creator.handle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              View @{creator.handle}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onEditProfile}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              Setup Profile
            </button>
          )}
          <button
            type="button"
            onClick={onWriteNew}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
          >
            <PenLine className="h-3.5 w-3.5" />
            Write Article
          </button>
        </div>
      </div>

      {posts.length === 0 ? (
        <div
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          <p className="text-sm text-[var(--muted)]">
            You have not published any articles yet.
          </p>
          <button
            type="button"
            onClick={onWriteNew}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
          >
            <PenLine className="h-3.5 w-3.5" />
            Write your first article
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {posts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-shadow hover:shadow-[var(--shadow-md)]"
              style={{ boxShadow: "var(--shadow-sm)" }}
            >
              <button
                type="button"
                onClick={() => onOpenPost(post.id)}
                className="aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)] cursor-pointer"
              >
                <ArticleCover
                  slug={post.slug}
                  title={post.title}
                  className="transition-transform duration-500 group-hover:scale-[1.03]"
                />
              </button>
              <div className="flex flex-1 flex-col justify-between p-5">
                <button
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="text-left cursor-pointer"
                >
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                    {post.title}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">
                    {post.summary}
                  </p>
                </button>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4 font-mono text-xs text-[var(--muted)] tabular-nums">
                  <span>
                    <span className="font-medium text-[var(--fg)]">
                      {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                    </span>
                    {" · "}
                    {post.maxSupply > 0
                      ? `${post.mintedCount}/${post.maxSupply} collected`
                      : `${post.mintedCount} collected`}
                  </span>
                  <div className="flex items-center gap-2.5">
                    <span className="font-semibold text-[var(--accent)]">
                      {formatGnot(post.totalEarnedUgnot)} earned
                    </span>
                    <button
                      type="button"
                      onClick={() => onEditPost(post)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
