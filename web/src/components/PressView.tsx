import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BookOpen, Check, Gift, Plus, Users, X } from "lucide-react";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, CollectorPerk, PressIssue, PressPublication } from "@/types";

interface PressViewProps {
  publications: PressPublication[];
  issues: PressIssue[];
  perks: CollectorPerk[];
  posts: ArticlePost[];
  creatorHandle: string | null;
  isAuthenticated: boolean;
  onConnect: () => void;
  onSetupProfile: () => void;
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onCollectIssue: (issue: PressIssue) => Promise<void>;
  onClaimPerk: (perk: CollectorPerk) => Promise<void>;
  onCreatePublication: (params: {
    slug: string;
    title: string;
    description: string;
    editorCutPct: number;
  }) => Promise<void>;
  onPublishIssue: (params: {
    pubSlug: string;
    title: string;
    postIds: number[];
    priceGnot: number;
  }) => Promise<void>;
  onCreatePerk: (params: {
    postId: number;
    title: string;
    description: string;
  }) => Promise<void>;
}

export const PressView: React.FC<PressViewProps> = ({
  publications,
  issues,
  perks,
  posts,
  creatorHandle,
  isAuthenticated,
  onConnect,
  onSetupProfile,
  onOpenPost,
  onOpenCreator,
  onCollectIssue,
  onClaimPerk,
  onCreatePublication,
  onPublishIssue,
  onCreatePerk,
}) => {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [modal, setModal] = useState<"pub" | "issue" | "perk" | null>(null);

  // New Publication form
  const [pubSlug, setPubSlug] = useState("");
  const [pubTitle, setPubTitle] = useState("");
  const [pubDesc, setPubDesc] = useState("");
  const [pubCutPct, setPubCutPct] = useState("15");

  // Publish Issue form
  const [issuePubSlug, setIssuePubSlug] = useState("");
  const [issueTitle, setIssueTitle] = useState("");
  const [issuePriceGnot, setIssuePriceGnot] = useState("1");
  const [selectedPostIds, setSelectedPostIds] = useState<number[]>([]);

  // Create Perk form
  const [perkPostId, setPerkPostId] = useState<string>("");
  const [perkTitle, setPerkTitle] = useState("");
  const [perkDesc, setPerkDesc] = useState("");

  const postById = useMemo(() => new Map(posts.map((p) => [p.id, p])), [posts]);
  const myPublications = useMemo(
    () =>
      creatorHandle
        ? publications.filter(
            (p) => p.editorHandle.toLowerCase() === creatorHandle.toLowerCase()
          )
        : [],
    [publications, creatorHandle]
  );

  const openCreatorModal = (kind: "pub" | "issue" | "perk") => {
    if (!isAuthenticated) {
      onConnect();
      return;
    }
    if (!creatorHandle) {
      onSetupProfile();
      return;
    }
    if (kind === "issue") {
      if (myPublications.length > 0 && !issuePubSlug) {
        setIssuePubSlug(myPublications[0].slug);
      }
      if (selectedPostIds.length === 0 && posts.length > 0) {
        setSelectedPostIds([posts[0].id]);
      }
    }
    if (kind === "perk" && !perkPostId && posts.length > 0) {
      setPerkPostId(String(posts[0].id));
    }
    setModal(kind);
  };

  const togglePostSelection = (id: number) => {
    setSelectedPostIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 12 ? [...prev, id] : prev
    );
  };

  const handleCollect = async (issue: PressIssue) => {
    if (!isAuthenticated) {
      onConnect();
      return;
    }
    setBusyId(`issue-${issue.id}`);
    try {
      await onCollectIssue(issue);
    } finally {
      setBusyId(null);
    }
  };

  const handleClaim = async (perk: CollectorPerk) => {
    if (!isAuthenticated) {
      onConnect();
      return;
    }
    setBusyId(`perk-${perk.id}`);
    try {
      await onClaimPerk(perk);
    } finally {
      setBusyId(null);
    }
  };

  const submitPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug =
      pubSlug.trim().toLowerCase() ||
      pubTitle
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    if (!cleanSlug || !pubTitle.trim()) return;
    setModal(null);
    await onCreatePublication({
      slug: cleanSlug,
      title: pubTitle.trim(),
      description: pubDesc.trim(),
      editorCutPct: Math.min(50, Math.max(0, Number(pubCutPct) || 0)),
    });
    setPubSlug("");
    setPubTitle("");
    setPubDesc("");
    setIssuePubSlug(cleanSlug);
  };

  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSlug = issuePubSlug || myPublications[0]?.slug || "";
    if (!targetSlug || !issueTitle.trim() || selectedPostIds.length === 0) return;
    setModal(null);
    await onPublishIssue({
      pubSlug: targetSlug,
      title: issueTitle.trim(),
      postIds: selectedPostIds,
      priceGnot: Math.max(0, Number(issuePriceGnot) || 0),
    });
    setIssueTitle("");
    setSelectedPostIds([]);
  };

  const submitPerk = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = Number(perkPostId);
    if (!pid || !perkTitle.trim()) return;
    setModal(null);
    await onCreatePerk({
      postId: pid,
      title: perkTitle.trim(),
      description: perkDesc.trim(),
    });
    setPerkTitle("");
    setPerkDesc("");
  };

  return (
    <div className="mx-auto max-w-[1040px] pb-20">
      <header className="flex flex-col gap-5 border-b border-[var(--border)] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[var(--fg)] sm:text-5xl">
            Curated Issues &amp; Perks
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--muted)]">
            Multi-author magazine issues with automatic revenue splits and collector perks verified on-chain.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openCreatorModal("pub")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            New Publication
          </button>
          <button
            type="button"
            onClick={() => openCreatorModal("issue")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Publish Issue
          </button>
        </div>
      </header>

      {/* Curated Publications & Issues */}
      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
            Curated Issues
          </h2>
          <span className="font-mono text-xs text-[var(--muted)]">
            {publications.length} publication{publications.length === 1 ? "" : "s"} · {issues.length} issue{issues.length === 1 ? "" : "s"}
          </span>
        </div>

        {issues.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <p className="text-sm text-[var(--muted)]">
              No curated issues published yet. Create a publication and bundle essays into Issue #1.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {issues.map((issue) => {
              const pub = publications.find((p) => p.slug === issue.pubSlug);
              const editorPct = pub ? (pub.editorCutBps / 100).toFixed(0) : "15";
              const writersPct = 100 - Number(editorPct);
              const isBusy = busyId === `issue-${issue.id}`;

              return (
                <article
                  key={issue.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--border-strong)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                        {pub?.title || issue.pubSlug} · Issue #{issue.number}
                      </span>
                      <span className="font-mono text-xs text-[var(--muted)]">
                        {issue.collectedCount} collected
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--fg)]">
                      {issue.title}
                    </h3>
                    {pub?.description && (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                        {pub.description}
                      </p>
                    )}

                    {/* Included essays */}
                    <div className="mt-5 border-t border-[var(--border)] pt-4">
                      <div className="text-xs font-medium text-[var(--muted)]">
                        Included Essays ({issue.postIds.length})
                      </div>
                      <ul className="mt-2.5 space-y-2">
                        {issue.postIds.map((pid) => {
                          const p = postById.get(pid);
                          return (
                            <li key={pid}>
                              <button
                                type="button"
                                onClick={() => onOpenPost(pid)}
                                className="group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                              >
                                <span className="flex items-center gap-2 truncate">
                                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                                  <span className="truncate font-medium group-hover:text-[var(--accent)]">
                                    {p ? p.title : `Essay #${pid}`}
                                  </span>
                                </span>
                                <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--muted)] group-hover:text-[var(--accent)]" />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    {/* Payout breakdown */}
                    <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--border)] pt-3 font-mono text-xs text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        {writersPct}% to featured writers
                      </span>
                      {pub && (
                        <button
                          type="button"
                          onClick={() => onOpenCreator(pub.editorHandle)}
                          className="hover:text-[var(--fg)] cursor-pointer"
                        >
                          {editorPct}% curator (@{pub.editorHandle})
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
                    <div>
                      <div className="text-xs text-[var(--muted)]">Issue Price</div>
                      <div className="font-mono text-base font-semibold text-[var(--fg)]">
                        {issue.priceUgnot > 0 ? formatGnot(issue.priceUgnot) : "Free"}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCollect(issue)}
                      className="rounded-xl bg-[var(--fg)] px-4 py-2.5 text-sm font-medium text-[var(--bg)] hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
                    >
                      {isBusy ? "Confirming..." : isAuthenticated ? "Collect Issue" : "Sign in to Collect"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Collector-Gated Perks */}
      <section className="mt-14 border-t border-[var(--border)] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
              Collector Perks
            </h2>
            <span className="font-mono text-xs text-[var(--muted)]">
              {perks.length} active perk{perks.length === 1 ? "" : "s"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openCreatorModal("perk")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Perk
          </button>
        </div>

        {perks.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
            <p className="text-sm text-[var(--muted)]">
              No collector perks created yet. Reward your edition holders with an on-chain perk.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {perks.map((perk) => {
              const targetPost = postById.get(perk.postId);
              const isBusy = busyId === `perk-${perk.id}`;
              return (
                <div
                  key={perk.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)]">
                        <Gift className="h-3.5 w-3.5" />
                        @{perk.creator}
                      </span>
                      <span className="font-mono text-xs text-[var(--muted)]">
                        {perk.claimCount} claimed
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-xl font-semibold text-[var(--fg)]">
                      {perk.title}
                    </h3>
                    {perk.description && (
                      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                        {perk.description}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenPost(perk.postId)}
                      className="mt-3 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer"
                    >
                      Unlocked by holding: {targetPost ? targetPost.title : `Essay #${perk.postId}`}
                    </button>
                  </div>

                  <div className="mt-5 flex justify-end border-t border-[var(--border)] pt-4">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleClaim(perk)}
                      className="rounded-xl border border-[var(--border-strong)] px-4 py-2 text-sm font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {isBusy ? "Claiming..." : isAuthenticated ? "Claim Perk" : "Sign in to Claim"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modals for Create Publication, Publish Issue, Create Perk */}
      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setModal(null)}
          >
            {modal === "pub" && (
              <motion.form
                onSubmit={submitPublication}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Launch Publication
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Publication Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Gno Quarterly"
                    value={pubTitle}
                    onChange={(e) => setPubTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Slug
                    </label>
                    <input
                      type="text"
                      placeholder="gno-quarterly"
                      value={pubSlug}
                      onChange={(e) => setPubSlug(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                      Curator Cut % (0-50)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={pubCutPct}
                      onChange={(e) => setPubCutPct(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Curated essays on permanent publishing and open protocols."
                    value={pubDesc}
                    onChange={(e) => setPubDesc(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                >
                  Create Publication On-Chain
                </button>
              </motion.form>
            )}

            {modal === "issue" && (
              <motion.form
                onSubmit={submitIssue}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Publish Curated Issue
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {myPublications.length === 0 ? (
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5 text-center space-y-3">
                    <p className="text-sm text-[var(--muted)]">
                      You need a publication before publishing an issue.
                    </p>
                    <button
                      type="button"
                      onClick={() => setModal("pub")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Launch Publication First
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                          Publication
                        </label>
                        <select
                          value={issuePubSlug || myPublications[0].slug}
                          onChange={(e) => setIssuePubSlug(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        >
                          {myPublications.map((p) => (
                            <option key={p.slug} value={p.slug}>
                              {p.title}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                          Price (GNOT)
                        </label>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={issuePriceGnot}
                          onChange={(e) => setIssuePriceGnot(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                        Issue Title
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        placeholder="Issue 01: Permanent Web"
                        value={issueTitle}
                        onChange={(e) => setIssueTitle(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--muted)]">
                        <span>Select Essays to Bundle ({selectedPostIds.length} selected)</span>
                        <span className="font-mono">Max 12</span>
                      </div>
                      <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2">
                        {posts.map((p) => {
                          const checked = selectedPostIds.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => togglePostSelection(p.id)}
                              className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                checked
                                  ? "bg-[var(--accent-soft)] text-[var(--fg)]"
                                  : "text-[var(--muted)] hover:bg-[var(--surface)]"
                              }`}
                            >
                              <span className="truncate font-medium">
                                #{p.id} · {p.title} (@{p.authorHandle})
                              </span>
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                                  checked
                                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                                    : "border-[var(--border-strong)]"
                                }`}
                              >
                                {checked && <Check className="h-3 w-3" />}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={selectedPostIds.length === 0 || !issueTitle.trim()}
                      className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-40 cursor-pointer"
                    >
                      Publish Issue On-Chain
                    </button>
                  </>
                )}
              </motion.form>
            )}

            {modal === "perk" && (
              <motion.form
                onSubmit={submitPerk}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.97 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Create Collector Perk
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Unlocking Essay Edition
                  </label>
                  <select
                    value={perkPostId || String(posts[0]?.id || "")}
                    onChange={(e) => setPerkPostId(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    {posts.map((p) => (
                      <option key={p.id} value={p.id}>
                        #{p.id} · {p.title} (@{p.authorHandle})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Perk Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    placeholder="Private Reader Q&A Access"
                    value={perkTitle}
                    onChange={(e) => setPerkTitle(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--muted)]">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Exclusive access for collectors who hold this edition or tipped the author."
                    value={perkDesc}
                    onChange={(e) => setPerkDesc(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!perkTitle.trim() || posts.length === 0}
                  className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-40 cursor-pointer"
                >
                  Create Perk On-Chain
                </button>
              </motion.form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
