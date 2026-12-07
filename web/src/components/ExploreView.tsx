import React, { useMemo } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, CreatorProfile } from "@/types";

interface ExploreViewProps {
  posts: ArticlePost[];
  creators: CreatorProfile[];
  searchQuery: string;
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onQuickCollect: (post: ArticlePost) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  posts,
  creators,
  searchQuery,
  onOpenPost,
  onOpenCreator,
  onQuickCollect,
}) => {
  const creatorMap = useMemo(() => {
    const m = new Map<string, CreatorProfile>();
    creators.forEach((c) => m.set(c.handle, c));
    return m;
  }, [creators]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qHandle = q.replace(/^@+/, "");
    return posts.filter((p) => {
      const authorName = creatorMap.get(p.authorHandle)?.displayName.toLowerCase() || "";
      return (
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.authorHandle.toLowerCase().includes(qHandle) ||
        authorName.includes(qHandle) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, searchQuery, creatorMap]);

  const leadPost = filteredPosts[0];
  const gridPosts = filteredPosts.slice(1);

  return (
    <div className="space-y-12">
      {/* Featured Lead Story (Mirror / Paragraph Hero Card) */}
      {leadPost ? (
        <section
          className="group overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <button
              type="button"
              onClick={() => onOpenPost(leadPost.id)}
              className="aspect-[16/10] lg:aspect-auto lg:col-span-7 overflow-hidden bg-[var(--surface-subtle)] cursor-pointer text-left"
            >
              <ArticleCover
                slug={leadPost.slug}
                title={leadPost.title}
                className="transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />
            </button>

            <div className="flex flex-col justify-between p-7 lg:col-span-5 lg:p-9">
              <div>
                <button
                  type="button"
                  onClick={() => onOpenCreator(leadPost.authorHandle)}
                  className="inline-flex items-center gap-2.5 text-left cursor-pointer group/author"
                >
                  <CreatorAvatar
                    handle={leadPost.authorHandle}
                    displayName={
                      creatorMap.get(leadPost.authorHandle)?.displayName || leadPost.authorHandle
                    }
                    size="sm"
                  />
                  <span className="text-sm font-medium text-[var(--fg)] group-hover/author:text-[var(--accent)] transition-colors">
                    {creatorMap.get(leadPost.authorHandle)?.displayName || leadPost.authorHandle}
                  </span>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    @{leadPost.authorHandle}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenPost(leadPost.id)}
                  className="mt-4 block text-left cursor-pointer"
                >
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] leading-[1.16] group-hover:text-[var(--accent)] transition-colors">
                    {leadPost.title}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--muted)] line-clamp-3">
                    {leadPost.summary}
                  </p>
                </button>
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-5">
                <div className="font-mono text-xs text-[var(--muted)] tabular-nums">
                  <span className="font-semibold text-[var(--fg)]">
                    {leadPost.priceUgnot > 0 ? formatGnot(leadPost.priceUgnot) : "Free"}
                  </span>
                  {" / "}
                  {leadPost.maxSupply > 0
                    ? `${leadPost.mintedCount} of ${leadPost.maxSupply} collected`
                    : `${leadPost.mintedCount} collected`}
                </div>
                <button
                  type="button"
                  onClick={() => onQuickCollect(leadPost)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.97] hover:opacity-95 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Collect
                </button>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--muted)]">
          No articles match your search.
        </div>
      )}

      {/* Visual Article Grid */}
      {gridPosts.length > 0 && (
        <section>
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
              Recent Editions
            </h2>
            <span className="text-xs text-[var(--muted)]">{gridPosts.length} entries</span>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gridPosts.map((post) => {
              const authorName =
                creatorMap.get(post.authorHandle)?.displayName || post.authorHandle;
              return (
                <article
                  key={post.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
                  style={{ boxShadow: "var(--shadow-sm)" }}
                >
                  <button
                    type="button"
                    onClick={() => onOpenPost(post.id)}
                    className="aspect-[16/10] w-full overflow-hidden bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    <ArticleCover
                      slug={post.slug}
                      title={post.title}
                      className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenCreator(post.authorHandle)}
                        className="inline-flex items-center gap-2 text-left cursor-pointer group/a"
                      >
                        <CreatorAvatar
                          handle={post.authorHandle}
                          displayName={authorName}
                          size="sm"
                        />
                        <span className="text-xs font-medium text-[var(--fg)] group-hover/a:text-[var(--accent)] transition-colors">
                          {authorName}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPost(post.id)}
                        className="mt-3 block text-left cursor-pointer"
                      >
                        <h3 className="font-display text-xl font-semibold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                          {post.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)] line-clamp-2">
                          {post.summary}
                        </p>
                      </button>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                      <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                        <span className="font-medium text-[var(--fg)]">
                          {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                        </span>
                        {" / "}
                        {post.maxSupply > 0
                          ? `${post.mintedCount}/${post.maxSupply}`
                          : `${post.mintedCount} minted`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onQuickCollect(post)}
                        className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                      >
                        Collect
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Featured Creators Strip */}
      <section className="pt-2">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
            Creator Hubs
          </h2>
          <span className="text-xs text-[var(--muted)]">{creators.length} active</span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {creators.map((c) => (
            <button
              key={c.handle}
              type="button"
              onClick={() => onOpenCreator(c.handle)}
              className="group flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-shadow duration-200 hover:shadow-[var(--shadow-md)] cursor-pointer"
              style={{ boxShadow: "var(--shadow-sm)" }}
            >
              <CreatorAvatar handle={c.handle} displayName={c.displayName} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="font-display text-lg font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                      {c.displayName}
                    </span>
                    <span className="ml-2 font-mono text-xs text-[var(--muted)]">
                      @{c.handle}
                    </span>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)] line-clamp-2">
                  {c.bio}
                </p>
                <div className="mt-3 flex items-center gap-4 font-mono text-xs text-[var(--muted)] tabular-nums">
                  <span>{c.postCount} {c.postCount === 1 ? "article" : "articles"}</span>
                  <span>{c.editionCount} editions</span>
                  <span className="text-[var(--fg)] font-medium">
                    {formatGnot(c.totalTipsUgnot + c.totalSalesUgnot)} earned
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
