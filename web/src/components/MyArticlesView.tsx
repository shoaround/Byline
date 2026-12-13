import React, { useState } from "react";
import { ArrowUpRight, Award, BookOpen, Download, Image, Lock, Pencil, PenLine, Pin, Plus, Users, X } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { ArticlePost, ArticleSeries, CreatorMembership, CreatorProfile, PostCollectorEntry } from "@/types";

interface MyArticlesViewProps {
  creator: CreatorProfile | null;
  posts: ArticlePost[];
  coAuthoredPosts?: ArticlePost[];
  series?: ArticleSeries[];
  onOpenPost: (postId: number) => void;
  onEditPost: (post: ArticlePost) => void;
  onWriteNew: () => void;
  onEditProfile: () => void;
  onOpenPublicProfile: (handle: string) => void;
  onCloseCollecting?: (postId: number) => Promise<void> | void;
  onLoadCollectors?: (postId: number) => Promise<PostCollectorEntry[]>;
  onCreateSeries?: (slug: string, title: string, description: string) => Promise<void>;
  onAddPostToSeries?: (slug: string, postId: number) => Promise<void>;
  onSetPostCover?: (postId: number, coverUrl: string) => Promise<void>;
  onConfigureMembership?: (title: string, priceUgnot: number, durationDays: number) => Promise<void>;
  onLoadMembers?: (handle: string) => Promise<CreatorMembership[]>;
  onPinPost?: (postId: number) => Promise<void>;
  onSetMemberFreeCollect?: (postId: number, enabled: boolean) => Promise<void>;
}

export const MyArticlesView: React.FC<MyArticlesViewProps> = ({
  creator,
  posts,
  coAuthoredPosts = [],
  series = [],
  onOpenPost,
  onEditPost,
  onWriteNew,
  onEditProfile,
  onOpenPublicProfile,
  onCloseCollecting,
  onLoadCollectors,
  onCreateSeries,
  onAddPostToSeries,
  onSetPostCover,
  onConfigureMembership,
  onLoadMembers,
  onPinPost,
  onSetMemberFreeCollect,
}) => {
  const [rosterPost, setRosterPost] = useState<ArticlePost | null>(null);
  const [rosterEntries, setRosterEntries] = useState<PostCollectorEntry[]>([]);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [seriesFormOpen, setSeriesFormOpen] = useState(false);
  const [seriesSlug, setSeriesSlug] = useState("");
  const [seriesTitle, setSeriesTitle] = useState("");
  const [seriesDesc, setSeriesDesc] = useState("");
  const [creatingSeries, setCreatingSeries] = useState(false);
  const [coverEditId, setCoverEditId] = useState<number | null>(null);
  const [coverUrlDraft, setCoverUrlDraft] = useState("");
  const [savingCover, setSavingCover] = useState(false);
  const [memberFormOpen, setMemberFormOpen] = useState(false);
  const [memberTitle, setMemberTitle] = useState(creator?.membershipTitle || "Patron Pass");
  const [memberPriceGnot, setMemberPriceGnot] = useState(
    creator?.membershipPriceUgnot ? (creator.membershipPriceUgnot / 1_000_000).toString() : "2"
  );
  const [memberDays, setMemberDays] = useState(
    creator?.membershipDurationDays ? String(creator.membershipDurationDays) : "30"
  );
  const [savingMember, setSavingMember] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [membersList, setMembersList] = useState<CreatorMembership[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const totalEarned = posts.reduce((sum, p) => sum + (p.totalEarnedUgnot || 0), 0);
  const totalCollected = posts.reduce((sum, p) => sum + (p.mintedCount || 0), 0);

  const openRoster = async (post: ArticlePost) => {
    setRosterPost(post);
    if (!onLoadCollectors) {
      setRosterEntries([]);
      return;
    }
    setRosterLoading(true);
    try {
      const list = await onLoadCollectors(post.id);
      setRosterEntries(list);
    } catch {
      setRosterEntries([]);
    } finally {
      setRosterLoading(false);
    }
  };

  const downloadCsv = () => {
    if (!rosterPost) return;
    const header = "tokenId,serial,collector,collectorHandle,minter,paidUgnot,version,mintedHeight";
    const rows = rosterEntries.map((r) =>
      [
        r.tokenId,
        r.serial,
        r.collector,
        r.collectorHandle || "",
        r.minter,
        r.paidUgnot,
        r.version,
        r.mintedHeight,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${rosterPost.slug || `post-${rosterPost.id}`}-collectors.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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

      {creator && (
        <div className="mb-8 space-y-4 border-b border-[var(--border)] pb-6">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div>
              <div className="text-xs text-[var(--muted)]">Primary Sales</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalSalesUgnot)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Direct Tips</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalTipsUgnot)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Citation Royalties</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalCitationsUgnot || 0)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Memberships</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalMembershipUgnot || 0)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--muted)]">Followers / Members</div>
              <div className="mt-1 font-mono text-lg font-semibold text-[var(--fg)] tabular-nums">
                {creator.followerCount || 0} / {creator.memberCount || 0}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              {onConfigureMembership && (
                <button
                  type="button"
                  onClick={() => setMemberFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Award className="h-3.5 w-3.5 text-[var(--accent)]" />
                  {creator.membershipPriceUgnot ? `Membership: ${formatGnot(creator.membershipPriceUgnot)}` : "Setup Membership Tier"}
                </button>
              )}
              {onLoadMembers && (
                <button
                  type="button"
                  onClick={async () => {
                    setMembersOpen(true);
                    setMembersLoading(true);
                    try {
                      setMembersList(await onLoadMembers(creator.handle));
                    } finally {
                      setMembersLoading(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  Members ({creator.memberCount || 0})
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                const lines = [
                  "category,amountUgnot,detail",
                  `primary_sales,${creator.totalSalesUgnot},Total primary edition sales`,
                  `direct_tips,${creator.totalTipsUgnot},Supporter wall tips`,
                  `citation_royalties,${creator.totalCitationsUgnot || 0},2-hop citation royalties`,
                  `memberships,${creator.totalMembershipUgnot || 0},Season pass subscriptions`,
                  ...posts.map((p) => `article_${p.id},${p.totalEarnedUgnot},"${p.title.replace(/"/g, '""')}"`),
                ];
                const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `byline-${creator.handle}-revenue.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export Revenue CSV
            </button>
          </div>

          {memberFormOpen && onConfigureMembership && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ugnot = Math.round(parseFloat(memberPriceGnot || "0") * 1_000_000);
                const days = parseInt(memberDays || "30", 10);
                if (!Number.isFinite(ugnot) || ugnot < 0 || !Number.isFinite(days) || days <= 0) return;
                setSavingMember(true);
                try {
                  await onConfigureMembership(memberTitle.trim() || "Patron Pass", ugnot, days);
                  setMemberFormOpen(false);
                } finally {
                  setSavingMember(false);
                }
              }}
              className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-4"
            >
              <input
                type="text"
                required
                value={memberTitle}
                onChange={(e) => setMemberTitle(e.target.value)}
                placeholder="Tier title (e.g. Patron Pass)"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={memberPriceGnot}
                onChange={(e) => setMemberPriceGnot(e.target.value)}
                placeholder="Price (GNOT, 0=disable)"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <input
                type="number"
                min="1"
                max="3650"
                required
                value={memberDays}
                onChange={(e) => setMemberDays(e.target.value)}
                placeholder="Duration (days)"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingMember}
                className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50 cursor-pointer"
              >
                {savingMember ? "Saving..." : "Save Membership"}
              </button>
            </form>
          )}
        </div>
      )}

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
        <div className="space-y-6">
          {creator && onCreateSeries && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                  <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Editorial Series ({series.length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSeriesFormOpen((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  New Series
                </button>
              </div>
              {series.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {series.map((s) => (
                    <span
                      key={s.slug}
                      className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-xs text-[var(--fg)]"
                    >
                      {s.title} ({s.postIds.length})
                    </span>
                  ))}
                </div>
              )}
              {seriesFormOpen && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!seriesSlug.trim() || !seriesTitle.trim()) return;
                    setCreatingSeries(true);
                    try {
                      await onCreateSeries(
                        seriesSlug.trim().toLowerCase(),
                        seriesTitle.trim(),
                        seriesDesc.trim()
                      );
                      setSeriesSlug("");
                      setSeriesTitle("");
                      setSeriesDesc("");
                      setSeriesFormOpen(false);
                    } finally {
                      setCreatingSeries(false);
                    }
                  }}
                  className="mt-3 grid grid-cols-1 gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    required
                    value={seriesSlug}
                    onChange={(e) => setSeriesSlug(e.target.value)}
                    placeholder="series-slug"
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={seriesTitle}
                    onChange={(e) => setSeriesTitle(e.target.value)}
                    placeholder="Series title"
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={seriesDesc}
                      onChange={(e) => setSeriesDesc(e.target.value)}
                      placeholder="Short description"
                      className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={creatingSeries}
                      className="rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50 cursor-pointer"
                    >
                      {creatingSeries ? "Saving..." : "Create"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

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
                  coverUrl={post.coverUrl}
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

                <div className="mt-5 space-y-3 border-t border-[var(--border)] pt-4 font-mono text-xs text-[var(--muted)] tabular-nums">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <span className="font-medium text-[var(--fg)]">
                      {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                    </span>
                    {" · "}
                    {post.maxSupply > 0
                      ? `${post.mintedCount}/${post.maxSupply} collected`
                      : `${post.mintedCount} collected`}
                    {post.maxPerWallet ? ` · ${post.maxPerWallet}/wallet` : ""}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[var(--accent)]">
                      {formatGnot(post.totalEarnedUgnot)} earned
                    </span>
                    {onLoadCollectors && (
                      <button
                        type="button"
                        onClick={() => openRoster(post)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        <Users className="h-3 w-3" />
                        Collectors
                      </button>
                    )}
                    {onCloseCollecting && !post.collectClosed && (
                      <button
                        type="button"
                        onClick={() => onCloseCollecting(post.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--fg)] hover:border-[var(--error)] hover:text-[var(--error)] transition-colors cursor-pointer"
                      >
                        <Lock className="h-3 w-3" />
                        Close Collect
                      </button>
                    )}
                    {onSetPostCover && (
                      <button
                        type="button"
                        onClick={() => {
                          setCoverEditId(coverEditId === post.id ? null : post.id);
                          setCoverUrlDraft(post.coverUrl || "");
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                      >
                        <Image className="h-3 w-3" />
                        Cover
                      </button>
                    )}
                    {onPinPost && creator && (
                      <button
                        type="button"
                        onClick={() => onPinPost(creator.pinnedPostId === post.id ? 0 : post.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
                          creator.pinnedPostId === post.id
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                        }`}
                      >
                        <Pin className="h-3 w-3" />
                        {creator.pinnedPostId === post.id ? "Pinned" : "Pin"}
                      </button>
                    )}
                    {onSetMemberFreeCollect && (
                      <button
                        type="button"
                        onClick={() => onSetMemberFreeCollect(post.id, !post.memberFreeCollect)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-sans text-xs font-medium transition-colors cursor-pointer ${
                          post.memberFreeCollect
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                        }`}
                      >
                        <Award className="h-3 w-3" />
                        {post.memberFreeCollect ? "Member Free" : "Paid Only"}
                      </button>
                    )}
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

                  {onAddPostToSeries && series.length > 0 && (
                    <div className="flex items-center justify-between gap-2 font-sans">
                      <span className="text-[11px] text-[var(--muted)]">Series</span>
                      <select
                        aria-label={`Assign series for ${post.title}`}
                        value={post.seriesSlug || ""}
                        onChange={(e) => {
                          if (e.target.value) {
                            onAddPostToSeries(e.target.value, post.id);
                          }
                        }}
                        className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)] cursor-pointer"
                      >
                        <option value="">None</option>
                        {series.map((s) => (
                          <option key={s.slug} value={s.slug}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {coverEditId === post.id && onSetPostCover && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setSavingCover(true);
                        try {
                          await onSetPostCover(post.id, coverUrlDraft.trim());
                          setCoverEditId(null);
                        } finally {
                          setSavingCover(false);
                        }
                      }}
                      className="flex gap-2 font-sans"
                    >
                      <input
                        type="url"
                        value={coverUrlDraft}
                        onChange={(e) => setCoverUrlDraft(e.target.value)}
                        placeholder="https://... (leave empty to reset)"
                        className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={savingCover}
                        className="rounded-lg bg-[var(--fg)] px-2.5 py-1 text-xs font-medium text-[var(--bg)] disabled:opacity-40 cursor-pointer"
                      >
                        {savingCover ? "Saving..." : "Set Cover"}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
        </div>
      )}

      {rosterPost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setRosterPost(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Collector Roster"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                  Collector Roster
                </h3>
                <p className="text-xs text-[var(--muted)]">{rosterPost.title}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadCsv}
                  disabled={rosterEntries.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setRosterPost(null)}
                  aria-label="Close collector roster"
                  className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {rosterLoading ? (
              <p className="py-8 text-center text-xs text-[var(--muted)]">Loading collectors...</p>
            ) : rosterEntries.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--muted)]">No editions collected yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                    <tr>
                      <th className="py-2 pr-3 font-medium">Serial</th>
                      <th className="py-2 pr-3 font-medium">Collector</th>
                      <th className="py-2 pr-3 font-medium">Paid</th>
                      <th className="py-2 pr-3 font-medium">Version</th>
                      <th className="py-2 font-medium">Block</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] font-mono">
                    {rosterEntries.map((r) => (
                      <tr key={r.tokenId}>
                        <td className="py-2 pr-3 text-[var(--fg)]">#{r.serial}</td>
                        <td className="py-2 pr-3 text-[var(--fg)]">
                          {r.collectorHandle ? `@${r.collectorHandle}` : shortAddr(r.collector)}
                        </td>
                        <td className="py-2 pr-3 text-[var(--muted)]">
                          {r.paidUgnot > 0 ? formatGnot(r.paidUgnot) : "Free"}
                        </td>
                        <td className="py-2 pr-3 text-[var(--muted)]">v{r.version}</td>
                        <td className="py-2 text-[var(--muted)]">#{r.mintedHeight}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
      {coAuthoredPosts.length > 0 && (
        <section className="mt-10 border-t border-[var(--border)] pt-6">
          <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
            Co-Authored Collaborations ({coAuthoredPosts.length})
          </h2>
          <div className="mt-3 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {coAuthoredPosts.map((cp) => (
              <button
                key={cp.id}
                type="button"
                onClick={() => onOpenPost(cp.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-semibold text-[var(--fg)]">{cp.title}</div>
                  <div className="font-mono text-[11px] text-[var(--muted)]">
                    Lead @{cp.authorHandle} · {(cp.coAuthorBps / 100).toFixed(0)}% co-author split
                  </div>
                </div>
                <span className="font-mono font-semibold text-[var(--accent)]">
                  {formatGnot(cp.totalEarnedUgnot)} pool
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {membersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setMembersOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Active Members"
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                Active Members ({membersList.length})
              </h3>
              <button
                type="button"
                onClick={() => setMembersOpen(false)}
                aria-label="Close members modal"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              {membersLoading ? (
                <p className="py-8 text-center text-xs text-[var(--muted)]">Loading members...</p>
              ) : membersList.length === 0 ? (
                <p className="py-8 text-center text-xs text-[var(--muted)]">No active members yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border)] text-xs font-mono">
                  {membersList.map((m) => (
                    <div key={m.member} className="flex items-center justify-between py-2.5">
                      <span className="text-[var(--fg)]">
                        {m.memberHandle ? `@${m.memberHandle}` : shortAddr(m.member)}
                      </span>
                      <span className="text-[var(--accent)]">{formatGnot(m.paidUgnot)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
