import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, Coins, Copy, ExternalLink, GitBranch, List, MessageSquare, Share2, ShieldCheck, Sparkles } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { MarkdownView, extractMarkdownHeadings } from "@/components/MarkdownView";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { ArticlePost, CreatorProfile, PostNote } from "@/types";

interface ArticleReaderViewProps {
  post: ArticlePost;
  author: CreatorProfile | null;
  allPosts: ArticlePost[];
  notes: PostNote[];
  body: string;
  gnowebUrl: string;
  isAuthenticated: boolean;
  canPostNote: boolean;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onConnect: () => void;
  onBack: () => void;
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onOpenCollect: () => void;
  onOpenTip: () => void;
  onCopyReferral: () => void;
  onPostNote: (body: string) => Promise<void>;
}

export const ArticleReaderView: React.FC<ArticleReaderViewProps> = ({
  post,
  author,
  allPosts,
  notes,
  body,
  gnowebUrl,
  isAuthenticated,
  canPostNote,
  isBookmarked,
  onToggleBookmark,
  onConnect,
  onBack,
  onOpenPost,
  onOpenCreator,
  onOpenCollect,
  onOpenTip,
  onCopyReferral,
  onPostNote,
}) => {
  const [noteDraft, setNoteDraft] = useState("");
  const [submittingNote, setSubmittingNote] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [copiedHash, setCopiedHash] = useState<"content" | "chain" | null>(null);

  const headings = useMemo(() => extractMarkdownHeadings(body), [body]);

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      setReadProgress(Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)));
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [post.id]);

  const copyProof = (kind: "content" | "chain", val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedHash(kind);
    window.setTimeout(() => setCopiedHash(null), 1800);
  };
  const words = body.trim().split(/\s+/).length;
  const readMins = Math.max(1, Math.round(words / 200));

  const postMap = new Map(allPosts.map((p) => [p.id, p]));
  const citedPosts = (post.citedPostIds || [])
    .map((id) => postMap.get(id))
    .filter((p): p is ArticlePost => Boolean(p));
  const hop1Set = new Set(citedPosts.map((p) => p.id));
  const hop2Seen = new Set<number>();
  const hop2CitedPosts: ArticlePost[] = [];
  for (const hp of citedPosts) {
    for (const ancId of hp.citedPostIds || []) {
      if (ancId !== post.id && !hop1Set.has(ancId) && !hop2Seen.has(ancId)) {
        hop2Seen.add(ancId);
        const anc = postMap.get(ancId);
        if (anc) hop2CitedPosts.push(anc);
      }
    }
  }
  const citedByPosts = (post.citedByPostIds || [])
    .map((id) => postMap.get(id))
    .filter((p): p is ArticlePost => Boolean(p));
  const hop1PoolRatio = hop2CitedPosts.length > 0 ? 0.75 : 1;
  const perCitationPct =
    citedPosts.length > 0 && post.citationBps
      ? ((post.citationBps / 100) * hop1PoolRatio / citedPosts.length).toFixed(2).replace(/\.?0+$/, "")
      : null;
  const perHop2Pct =
    hop2CitedPosts.length > 0 && post.citationBps
      ? ((post.citationBps / 100) * 0.25 / hop2CitedPosts.length).toFixed(2).replace(/\.?0+$/, "")
      : null;

  const submitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteDraft.trim()) return;
    setSubmittingNote(true);
    try {
      await onPostNote(noteDraft.trim());
      setNoteDraft("");
    } finally {
      setSubmittingNote(false);
    }
  };

  return (
    <div className="mx-auto max-w-[720px] pb-28">
      {/* Reading Progress Bar (Medium / Paragraph style) */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 h-[2.5px] bg-[var(--accent)] transition-[width] duration-75"
        style={{ width: `${readProgress}%` }}
      />

      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </button>

      {/* Editorial Cover Banner */}
      <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]">
        <ArticleCover slug={post.slug} title={post.title} />
      </div>

      {/* Article Header */}
      <header className="mt-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight text-[var(--fg)] sm:text-[44px] leading-[1.12]">
          {post.title}
        </h1>
        {post.summary && (
          <p className="mt-4 text-lg leading-relaxed text-[var(--muted)]">
            {post.summary}
          </p>
        )}

        {/* Author & Meta Strip */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-y border-[var(--border)] py-4">
          <button
            type="button"
            onClick={() => onOpenCreator(post.authorHandle)}
            className="flex items-center gap-3 text-left cursor-pointer group"
          >
            <CreatorAvatar
              handle={post.authorHandle}
              displayName={author?.displayName || post.authorHandle}
              size="md"
            />
            <div>
              <div className="text-sm font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                {author?.displayName || post.authorHandle}
              </div>
              <div className="font-mono text-xs text-[var(--muted)]">
                @{post.authorHandle} · {readMins} min read · Block #{post.createdHeight}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {author && (
              <button
                type="button"
                onClick={onOpenTip}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
              >
                <Coins className="h-3.5 w-3.5" />
                Tip
              </button>
            )}
            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={isBookmarked ? "Remove bookmark" : "Save to reading list"}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isBookmarked
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? "fill-current" : ""}`} />
              {isBookmarked ? "Saved" : "Save"}
            </button>
            <a
              href={gnowebUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              gnoweb
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Auto Table of Contents (appears cleanly when essay has 2+ headings) */}
      {headings.length >= 2 && (
        <nav
          aria-label="Table of contents"
          className="mt-7 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-4 py-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
            <List className="h-3.5 w-3.5 text-[var(--muted)]" />
            Contents
          </div>
          <ul className="mt-2.5 space-y-1.5 text-sm">
            {headings.map((h) => (
              <li key={h.id} className={h.level === 3 ? "pl-4" : ""}>
                <a
                  href={`#${h.id}`}
                  className="text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {/* Distraction-Free Editorial Prose (Publicly readable; wallet only needed for on-chain actions) */}
      <article className="mt-9">
        <MarkdownView content={body} />
      </article>

      {/* Tags Footer */}
          {post.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2 border-t border-[var(--border)] pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-[var(--surface-subtle)] px-3 py-1 font-mono text-xs text-[var(--muted)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Citation Royalty Tree & Permanent Proof */}
          {(citedPosts.length > 0 || citedByPosts.length > 0 || post.contentHash) && (
            <section className="mt-10 space-y-5 border-t border-[var(--border)] pt-8">
              {citedPosts.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                      <GitBranch className="h-4 w-4 text-[var(--accent)]" />
                      Citation Royalties
                    </h2>
                    {post.citationBps ? (
                      <span className="font-mono text-xs text-[var(--accent)]">
                        {(post.citationBps / 100).toFixed(0)}% shared upstream
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-3 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    {citedPosts.map((cp) => (
                      <button
                        key={cp.id}
                        type="button"
                        onClick={() => onOpenPost(cp.id)}
                        className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--fg)] group-hover:text-[var(--accent)]">
                            {cp.title}
                          </div>
                          <div className="font-mono text-xs text-[var(--muted)]">
                            Hop-1 · @{cp.authorHandle}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {perCitationPct && (
                            <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                              {perCitationPct}%
                            </span>
                          )}
                          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--muted)] group-hover:text-[var(--accent)]" />
                        </div>
                      </button>
                    ))}
                  </div>
                  {hop2CitedPosts.length > 0 && (
                    <div className="mt-3">
                      <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[var(--muted)]">
                        <span>Hop-2 Upstream Ancestors</span>
                        <span>25% of citation pool</span>
                      </div>
                      <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]/70">
                        {hop2CitedPosts.map((hp) => (
                          <button
                            key={hp.id}
                            type="button"
                            onClick={() => onOpenPost(hp.id)}
                            className="group flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-medium text-[var(--fg)] group-hover:text-[var(--accent)]">
                                {hp.title}
                              </div>
                              <div className="font-mono text-[11px] text-[var(--muted)]">
                                Hop-2 · @{hp.authorHandle}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {perHop2Pct && (
                                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                                  {perHop2Pct}%
                                </span>
                              )}
                              <ArrowUpRight className="h-3 w-3 text-[var(--muted)] group-hover:text-[var(--accent)]" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {citedByPosts.length > 0 && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-[var(--fg)]">
                      Cited By ({citedByPosts.length})
                    </h3>
                    {post.citationEarnedUgnot ? (
                      <span className="font-mono text-xs text-[var(--accent)]">
                        {formatGnot(post.citationEarnedUgnot)} earned from citations
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {citedByPosts.map((dp) => (
                      <button
                        key={dp.id}
                        type="button"
                        onClick={() => onOpenPost(dp.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        {dp.title}
                        <ArrowUpRight className="h-3 w-3 text-[var(--muted)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Mirror-Style Permanent On-Chain Verification Footer */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                    Verified On-Chain · Revision v{post.version || 1}
                  </span>
                  <a
                    href={gnowebUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-[var(--accent)] hover:underline"
                  >
                    Verify on gnoweb
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <dl className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] text-[var(--muted)]">Author Address</dt>
                    <dd className="mt-0.5 font-mono text-[var(--fg)]">{shortAddr(post.authorAddr)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-[var(--muted)]">Block Height</dt>
                    <dd className="mt-0.5 font-mono text-[var(--fg)]">#{post.createdHeight.toLocaleString()}</dd>
                  </div>
                  {post.contentHash && (
                    <div>
                      <dt className="text-[11px] text-[var(--muted)]">Content SHA-256</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-[var(--fg)]">
                        <span>{post.contentHash.slice(0, 18)}...</span>
                        <button
                          type="button"
                          onClick={() => copyProof("content", post.contentHash!)}
                          aria-label="Copy content hash"
                          className="rounded p-0.5 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          {copiedHash === "content" ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </dd>
                    </div>
                  )}
                  {post.chainHash && (
                    <div>
                      <dt className="text-[11px] text-[var(--muted)]">Revision Chain Hash</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-[var(--fg)]">
                        <span>{post.chainHash.slice(0, 18)}...</span>
                        <button
                          type="button"
                          onClick={() => copyProof("chain", post.chainHash!)}
                          aria-label="Copy chain hash"
                          className="rounded p-0.5 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          {copiedHash === "chain" ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            </section>
          )}

          {/* Collector Notes (Edition-Gated Marginalia) */}
          <section className="mt-10 border-t border-[var(--border)] pt-8">
            <div className="flex items-center justify-between">
              <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                <MessageSquare className="h-4 w-4 text-[var(--muted)]" />
                Collector Notes ({notes.length})
              </h2>
              <span className="text-xs text-[var(--muted)]">
                Edition holders & author
              </span>
            </div>

            {notes.length > 0 && (
              <div className="mt-4 space-y-3">
                {notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
                  >
                    <div className="flex items-center justify-between font-mono text-xs text-[var(--muted)]">
                      <span className="font-semibold text-[var(--fg)]">
                        {n.authorHandle ? `@${n.authorHandle}` : shortAddr(n.author)}
                      </span>
                      <span>Block #{n.createdHeight}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg)]">
                      {n.body}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {isAuthenticated && !canPostNote ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <span className="text-xs text-[var(--muted)]">
                  Hold an edition of this essay to leave a permanent collector note.
                </span>
                <button
                  type="button"
                  onClick={onOpenCollect}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Collect to Unlock
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  if (!isAuthenticated) {
                    e.preventDefault();
                    onConnect();
                    return;
                  }
                  submitNote(e);
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  maxLength={400}
                  disabled={isAuthenticated && !canPostNote}
                  placeholder={
                    isAuthenticated
                      ? "Add a permanent collector note..."
                      : "Sign in to leave a collector note..."
                  }
                  className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={submittingNote || (isAuthenticated && (!canPostNote || !noteDraft.trim()))}
                  className="rounded-xl bg-[var(--fg)] px-4 py-2.5 text-xs font-medium text-[var(--bg)] hover:opacity-90 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {!isAuthenticated ? "Sign in" : submittingNote ? "Posting..." : "Post Note"}
                </button>
              </form>
            )}
          </section>

          {/* Floating Bottom Action Dock */}
          <div
            className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/95 p-2 backdrop-blur-md"
            style={{ boxShadow: "var(--shadow-float)" }}
          >
            <button
              type="button"
              onClick={onOpenCollect}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.97] hover:opacity-95 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Collect{" "}
              <span className="font-mono opacity-90">
                ({post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"})
              </span>
            </button>

            {author && (
              <button
                type="button"
                onClick={onOpenTip}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Coins className="h-3.5 w-3.5 text-[var(--muted)]" />
                Tip
              </button>
            )}

            <button
              type="button"
              onClick={onCopyReferral}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
              title="Copy referral link (earns 5% on paid collects)"
            >
              <Share2 className="h-3.5 w-3.5 text-[var(--muted)]" />
              Share (5%)
            </button>

            <button
              type="button"
              onClick={onToggleBookmark}
              aria-label={isBookmarked ? "Remove bookmark" : "Save story"}
              className={`inline-flex items-center justify-center rounded-xl p-2.5 transition-colors cursor-pointer ${
                isBookmarked
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]"
              }`}
              title={isBookmarked ? "Saved in Reading List" : "Save to Reading List"}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? "fill-current" : ""}`} />
            </button>
          </div>
    </div>
  );
};
