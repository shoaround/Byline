import React, { useState } from "react";
import { Award, Plus, Send, XCircle } from "lucide-react";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { ArticlePost, BountyItem, BountyStats } from "@/types";

interface BountiesViewProps {
  bounties: BountyItem[];
  stats: BountyStats | null;
  myPosts: ArticlePost[];
  viewerAddr: string;
  busy: boolean;
  onOpenPost: (postId: number) => void;
  onCreateBounty: (params: { title: string; brief: string; tagsCsv: string; rewardGnot: string }) => Promise<void>;
  onSubmitArticle: (bountyId: number, postId: number) => Promise<void>;
  onAwardBounty: (bountyId: number, postId: number) => Promise<void>;
  onCancelBounty: (bountyId: number) => Promise<void>;
}

export const BountiesView: React.FC<BountiesViewProps> = ({
  bounties,
  stats,
  myPosts,
  viewerAddr,
  busy,
  onOpenPost,
  onCreateBounty,
  onSubmitArticle,
  onAwardBounty,
  onCancelBounty,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [tagsCsv, setTagsCsv] = useState("gno,research");
  const [rewardGnot, setRewardGnot] = useState("2");
  const [selectedPostByBounty, setSelectedPostByBounty] = useState<Record<number, number>>({});

  const submitNewBounty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !brief.trim()) return;
    await onCreateBounty({
      title: title.trim(),
      brief: brief.trim(),
      tagsCsv: tagsCsv.trim(),
      rewardGnot: rewardGnot.trim(),
    });
    setTitle("");
    setBrief("");
    setShowCreate(false);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
            Research Bounties
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Escrowed GNOT commissions awarded atomically to winning essays and their 2-hop citations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Post Bounty
        </button>
      </div>

      {stats && (
        <div className="mb-8 grid grid-cols-3 gap-4 border-b border-[var(--border)] pb-6">
          <div>
            <div className="text-xs text-[var(--muted)]">Open Bounties</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--fg)] tabular-nums">
              {stats.openBounties}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">Escrowed Reward</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--fg)] tabular-nums">
              {formatGnot(stats.totalEscrowedUgnot)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">Total Awarded</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--accent)] tabular-nums">
              {formatGnot(stats.totalAwardedUgnot)}
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={submitNewBounty}
          className="mb-8 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">Escrow New Research Bounty</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--muted)]">Bounty Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="GnoVM Gas Metering Deep Dive"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--muted)]">Reward (GNOT)</label>
              <input
                required
                type="number"
                step="0.1"
                min="0.1"
                value={rewardGnot}
                onChange={(e) => setRewardGnot(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-sm text-[var(--fg)]"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--muted)]">Research Brief</label>
            <textarea
              required
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder="Benchmark AVL vs Go map storage costs with reproducible gno test vectors."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)]"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={tagsCsv}
              onChange={(e) => setTagsCsv(e.target.value)}
              placeholder="tags,comma,separated"
              className="w-60 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)]"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                Escrow {rewardGnot || "0"} GNOT
              </button>
            </div>
          </div>
        </form>
      )}

      {bounties.length === 0 ? (
        <div
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--muted)]"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          No research bounties posted yet. Click Post Bounty to commission the first essay.
        </div>
      ) : (
        <div className="space-y-5">
          {bounties.map((b) => {
            const isSponsor = Boolean(viewerAddr && viewerAddr === b.sponsor);
            const defaultPostId = selectedPostByBounty[b.id] || myPosts[0]?.id || 0;
            return (
              <article
                key={b.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
                style={{ boxShadow: "var(--shadow-sm)" }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="font-mono text-xs text-[var(--muted)]">
                      Bounty #{b.id} · Sponsor {shortAddr(b.sponsor)} · {b.status.toUpperCase()}
                    </div>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[var(--fg)]">{b.title}</h2>
                    <p className="mt-2 text-sm text-[var(--muted)]">{b.brief}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-lg font-semibold text-[var(--accent)] tabular-nums">
                      {formatGnot(b.rewardUgnot)}
                    </div>
                    <div className="text-[11px] text-[var(--muted)]">
                      {b.submissions.length} submission{b.submissions.length === 1 ? "" : "s"}
                    </div>
                  </div>
                </div>

                {b.submissions.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-[var(--border)] pt-4">
                    <div className="text-xs font-semibold text-[var(--fg)]">Submitted Articles</div>
                    {b.submissions.map((sub) => (
                      <div
                        key={sub.postId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenPost(sub.postId)}
                          className="font-medium text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          #{sub.postId} {sub.title || `Post #${sub.postId}`}{" "}
                          <span className="font-mono text-[var(--muted)]">(@{sub.authorHandle})</span>
                        </button>
                        {b.status === "awarded" && b.winnerPostId === sub.postId ? (
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-500">
                            <Award className="h-3.5 w-3.5" />
                            Winner
                          </span>
                        ) : (
                          b.status === "open" &&
                          isSponsor && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onAwardBounty(b.id, sub.postId)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                            >
                              <Award className="h-3 w-3" />
                              Award Bounty
                            </button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {b.status === "open" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                    {myPosts.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={`Select article for bounty ${b.id}`}
                          value={defaultPostId}
                          onChange={(e) =>
                            setSelectedPostByBounty((prev) => ({ ...prev, [b.id]: Number(e.target.value) }))
                          }
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)]"
                        >
                          {myPosts.map((p) => (
                            <option key={p.id} value={p.id}>
                              #{p.id} {p.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={busy || !defaultPostId}
                          onClick={() => onSubmitArticle(b.id, defaultPostId)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer"
                        >
                          <Send className="h-3 w-3" />
                          Submit Article
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-[var(--muted)]">
                        Publish an article in Studio to submit for this bounty.
                      </span>
                    )}

                    {isSponsor && b.submissions.length === 0 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancelBounty(b.id)}
                        className="inline-flex items-center gap-1 rounded-xl border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel & Refund
                      </button>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
