import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, BookOpen, Check, Coins, Copy, Download, ExternalLink, GitBranch, History, List, Maximize2, MessageSquare, Minimize2, Pin, Printer, Quote, Reply, Share2, ShieldCheck, Sparkles, Tag, X } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { ArticleCitationGraph } from "@/components/CitationGraphView";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { MarkdownView, extractMarkdownHeadings } from "@/components/MarkdownView";
import { formatGnot, shortAddr } from "@/lib/gno";
import { buildArticleMarkdownBadge, downloadArticleShareCardPng, exportArticleHtml, renderArticleShareCardDataUrl } from "@/lib/shareCard";
import type { ArticlePost, ArticleSeries, CollectorPerk, CreatorProfile, PostNote } from "@/types";

interface ReaderPrefs {
  size: "sm" | "md" | "lg";
  font: "serif" | "sans";
  width: "standard" | "wide";
}

const READER_PREFS_KEY = "byline-reader-prefs-v1";

function loadReaderPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(READER_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ReaderPrefs>;
      return {
        size: parsed.size === "sm" || parsed.size === "lg" ? parsed.size : "md",
        font: parsed.font === "sans" ? "sans" : "serif",
        width: parsed.width === "wide" ? "wide" : "standard",
      };
    }
  } catch {
    // ignore storage errors
  }
  return { size: "md", font: "serif", width: "standard" };
}

interface ArticleReaderViewProps {
  post: ArticlePost;
  author: CreatorProfile | null;
  allPosts: ArticlePost[];
  notes: PostNote[];
  series?: ArticleSeries | null;
  postPerks?: CollectorPerk[];
  floorPriceUgnot?: number | null;
  memberAddrs?: string[];
  focusMode?: boolean;
  body: string;
  gnowebUrl: string;
  isAuthenticated: boolean;
  isAuthor?: boolean;
  canPostNote: boolean;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  onToggleFocus?: () => void;
  onClaimPerk?: (perkId: number) => Promise<void>;
  onOpenMarket?: () => void;
  onConnect: () => void;
  onBack: () => void;
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onOpenCollect: () => void;
  onOpenTip: () => void;
  onCopyReferral: () => void;
  onPostNote: (body: string) => Promise<void>;
  onPostNoteWithQuote?: (quote: string, body: string) => Promise<void>;
  onReplyNote?: (parentNoteId: number, body: string) => Promise<void>;
  onPinNote?: (noteId: number) => Promise<void>;
  onCollectSeries?: (series: ArticleSeries, chapters: ArticlePost[]) => Promise<void>;
  onCiteQuote?: (post: ArticlePost, quote: string) => void;
  onSaveHighlight?: (quote: string) => void;
}

export const ArticleReaderView: React.FC<ArticleReaderViewProps> = ({
  post,
  author,
  allPosts,
  notes,
  series = null,
  postPerks = [],
  floorPriceUgnot = null,
  memberAddrs = [],
  focusMode = false,
  body,
  gnowebUrl,
  isAuthenticated,
  isAuthor = false,
  canPostNote,
  isBookmarked,
  onToggleBookmark,
  onToggleFocus,
  onClaimPerk,
  onOpenMarket,
  onConnect,
  onBack,
  onOpenPost,
  onOpenCreator,
  onOpenCollect,
  onOpenTip,
  onCopyReferral,
  onPostNote,
  onPostNoteWithQuote,
  onReplyNote,
  onPinNote,
  onCollectSeries,
  onCiteQuote,
  onSaveHighlight,
}) => {
  const [noteDraft, setNoteDraft] = useState("");
  const [noteQuoteDraft, setNoteQuoteDraft] = useState("");
  const [submittingNote, setSubmittingNote] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [pinningNoteId, setPinningNoteId] = useState<number | null>(null);
  const [claimingPerkId, setClaimingPerkId] = useState<number | null>(null);
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [savedHighlight, setSavedHighlight] = useState(false);
  const [sharePreviewUrl, setSharePreviewUrl] = useState<string | null>(null);
  const [collectingSeries, setCollectingSeries] = useState(false);
  const [resumeRatio, setResumeRatio] = useState<number | null>(() => {
    try {
      const raw = localStorage.getItem("byline-read-pos-v1");
      const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
      const val = map[String(post.id)];
      return typeof val === "number" && val >= 0.12 && val < 0.92 ? val : null;
    } catch {
      return null;
    }
  });
  const [prefs, setPrefs] = useState<ReaderPrefs>(loadReaderPrefs);
  const [readProgress, setReadProgress] = useState(0);
  const [copiedHash, setCopiedHash] = useState<"content" | "chain" | null>(null);
  const [selectedQuote, setSelectedQuote] = useState("");
  const [copiedQuote, setCopiedQuote] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const noteInputRef = useRef<HTMLInputElement>(null);
  const memberSet = useMemo(() => new Set(memberAddrs), [memberAddrs]);

  const updatePref = <K extends keyof ReaderPrefs>(key: K, val: ReaderPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: val };
      try {
        localStorage.setItem(READER_PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const headings = useMemo(() => extractMarkdownHeadings(body), [body]);

  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setReadProgress(ratio * 100);
      try {
        const raw = localStorage.getItem("byline-read-pos-v1");
        const map = raw ? (JSON.parse(raw) as Record<string, number>) : {};
        if (ratio >= 0.92) {
          if (map[String(post.id)] !== undefined) {
            delete map[String(post.id)];
            localStorage.setItem("byline-read-pos-v1", JSON.stringify(map));
          }
        } else if (ratio >= 0.12) {
          map[String(post.id)] = Number(ratio.toFixed(3));
          localStorage.setItem("byline-read-pos-v1", JSON.stringify(map));
        }
      } catch {
        // ignore storage errors
      }
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, [post.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();
      if (k === "f" && onToggleFocus) {
        e.preventDefault();
        onToggleFocus();
      } else if (k === "b") {
        e.preventDefault();
        onToggleBookmark();
      } else if (k === "j") {
        window.scrollBy({ top: 180, behavior: "smooth" });
      } else if (k === "k") {
        window.scrollBy({ top: -180, behavior: "smooth" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onToggleFocus, onToggleBookmark]);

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
      if (noteQuoteDraft.trim() && onPostNoteWithQuote) {
        await onPostNoteWithQuote(noteQuoteDraft.trim(), noteDraft.trim());
      } else {
        await onPostNote(noteDraft.trim());
      }
      setNoteDraft("");
      setNoteQuoteDraft("");
    } finally {
      setSubmittingNote(false);
    }
  };

  const handleTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() || "";
    if (sel.length >= 8 && sel.length <= 400) {
      setSelectedQuote(sel);
    } else if (!sel) {
      setSelectedQuote("");
    }
  };

  const revisionList =
    post.revisions && post.revisions.length > 0
      ? post.revisions
      : [
          {
            version: post.version || 1,
            contentHash: post.contentHash || "",
            chainHash: post.chainHash || "",
            updatedHeight: post.createdHeight,
            updatedUnix: post.createdUnix,
          },
        ];

  const seriesChapters = useMemo(() => {
    if (!series) return [];
    return series.postIds
      .map((id) => postMap.get(id))
      .filter((p): p is ArticlePost => Boolean(p));
  }, [series, postMap]);

  const seriesIndex = seriesChapters.findIndex((p) => p.id === post.id);
  const prevChapter = seriesIndex > 0 ? seriesChapters[seriesIndex - 1] : null;
  const nextChapter =
    seriesIndex >= 0 && seriesIndex < seriesChapters.length - 1
      ? seriesChapters[seriesIndex + 1]
      : null;

  const { rootNotes, repliesByParent } = useMemo(() => {
    const roots: PostNote[] = [];
    const replies = new Map<number, PostNote[]>();
    for (const n of notes) {
      if (n.parentNoteId && n.parentNoteId > 0) {
        const list = replies.get(n.parentNoteId) || [];
        list.push(n);
        replies.set(n.parentNoteId, list);
      } else {
        roots.push(n);
      }
    }
    const pinnedId = post.pinnedNoteId || 0;
    roots.sort((a, b) => {
      if (a.id === pinnedId) return -1;
      if (b.id === pinnedId) return 1;
      return b.id - a.id;
    });
    replies.forEach((arr) => arr.sort((a, b) => a.id - b.id));
    return { rootNotes: roots, repliesByParent: replies };
  }, [notes, post.pinnedNoteId]);

  const submitReply = async (parentId: number, e: React.FormEvent) => {
    e.preventDefault();
    if (!onReplyNote || !replyDraft.trim()) return;
    setSubmittingReply(true);
    try {
      await onReplyNote(parentId, replyDraft.trim());
      setReplyDraft("");
      setReplyTargetId(null);
    } finally {
      setSubmittingReply(false);
    }
  };

  const handlePinToggle = async (noteId: number) => {
    if (!onPinNote) return;
    setPinningNoteId(noteId);
    try {
      const target = post.pinnedNoteId === noteId ? 0 : noteId;
      await onPinNote(target);
    } finally {
      setPinningNoteId(null);
    }
  };

  return (
    <div
      className={`mx-auto pb-28 transition-[max-width] duration-200 ${
        prefs.width === "wide" ? "max-w-[900px]" : "max-w-[720px]"
      }`}
    >
      {/* Reading Progress Bar (Medium / Paragraph style) */}
      <div
        aria-hidden="true"
        className="fixed left-0 top-0 z-50 h-[2.5px] bg-[var(--accent)] transition-[width] duration-75"
        style={{ width: `${readProgress}%` }}
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </button>

        {/* Reader Typography Controls */}
        <div
          role="group"
          aria-label="Reader typography preferences"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium"
        >
          {(["sm", "md", "lg"] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => updatePref("size", sz)}
              className={`rounded-md px-2 py-0.5 uppercase cursor-pointer transition-colors ${
                prefs.size === sz
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {sz === "sm" ? "S" : sz === "md" ? "M" : "L"}
            </button>
          ))}
          <span className="mx-1 h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />
          {(["serif", "sans"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => updatePref("font", f)}
              className={`rounded-md px-2 py-0.5 capitalize cursor-pointer transition-colors ${
                prefs.font === f
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {f}
            </button>
          ))}
          <span className="mx-1 h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />
          {(["standard", "wide"] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => updatePref("width", w)}
              className={`rounded-md px-2 py-0.5 capitalize cursor-pointer transition-colors ${
                prefs.width === w
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {w}
            </button>
          ))}
          {onToggleFocus && (
            <>
              <span className="mx-1 h-3.5 w-px bg-[var(--border)]" aria-hidden="true" />
              <button
                type="button"
                onClick={onToggleFocus}
                title="Focus mode (F)"
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 cursor-pointer transition-colors ${
                  focusMode
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {focusMode ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
                Focus
              </button>
            </>
          )}
        </div>
      </div>

      {/* Editorial Cover Banner */}
      <div className="aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]">
        <ArticleCover slug={post.slug} title={post.title} coverUrl={post.coverUrl} />
      </div>

      {resumeRatio !== null && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <span className="text-[var(--muted)]">
            Continue reading from <span className="font-mono font-semibold text-[var(--fg)]">{Math.round(resumeRatio * 100)}%</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const docHeight = document.documentElement.scrollHeight - window.innerHeight;
                if (docHeight > 0) {
                  window.scrollTo({ top: Math.round(docHeight * resumeRatio), behavior: "smooth" });
                }
                setResumeRatio(null);
              }}
              className="rounded-lg bg-[var(--accent)] px-3 py-1 font-semibold text-[var(--accent-fg)] cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={() => setResumeRatio(null)}
              className="text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Series Banner */}
      {series && seriesChapters.length > 0 && (
        <div className="mt-6 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{series.title}</span>
            </div>
            <div className="flex items-center gap-3">
              {seriesIndex >= 0 && (
                <span className="font-mono text-[11px] text-[var(--muted)]">
                  Part {seriesIndex + 1} of {seriesChapters.length}
                </span>
              )}
              {seriesChapters.length >= 2 && onCollectSeries && (
                <button
                  type="button"
                  disabled={collectingSeries}
                  onClick={async () => {
                    setCollectingSeries(true);
                    try {
                      await onCollectSeries(series, seriesChapters);
                    } finally {
                      setCollectingSeries(false);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--fg)] px-2.5 py-1 text-[11px] font-medium text-[var(--bg)] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  {collectingSeries ? "Collecting..." : `Collect Series (${seriesChapters.length})`}
                </button>
              )}
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {seriesChapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onOpenPost(ch.id)}
                className={`rounded-lg px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  ch.id === post.id
                    ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                    : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                {idx + 1}. {ch.title}
              </button>
            ))}
          </div>
        </div>
      )}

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
      <article
        className={`mt-9 ${
          prefs.font === "sans" ? "editorial-prose-sans" : "font-serif"
        } ${
          prefs.size === "sm"
            ? "[&_.editorial-prose]:text-[0.96rem] [&_.editorial-prose]:leading-[1.78]"
            : prefs.size === "lg"
              ? "[&_.editorial-prose]:text-[1.22rem] [&_.editorial-prose]:leading-[1.9]"
              : ""
        }`}
        onMouseUp={handleTextSelection}
      >
        <MarkdownView content={body} />
      </article>

      {/* Series Prev / Next Chapter Navigation */}
      {(prevChapter || nextChapter) && (
        <nav
          aria-label="Series chapter navigation"
          className="mt-8 grid grid-cols-1 gap-3 border-t border-[var(--border)] pt-6 sm:grid-cols-2"
        >
          {prevChapter ? (
            <button
              type="button"
              onClick={() => onOpenPost(prevChapter.id)}
              className="flex flex-col items-start rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                <ArrowLeft className="h-3 w-3" /> Previous chapter
              </span>
              <span className="mt-1 text-sm font-medium text-[var(--fg)]">
                {prevChapter.title}
              </span>
            </button>
          ) : (
            <div />
          )}
          {nextChapter && (
            <button
              type="button"
              onClick={() => onOpenPost(nextChapter.id)}
              className="flex flex-col items-end rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-right hover:border-[var(--accent)] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--muted)]">
                Next chapter <ArrowRight className="h-3 w-3" />
              </span>
              <span className="mt-1 text-sm font-medium text-[var(--fg)]">
                {nextChapter.title}
              </span>
            </button>
          )}
        </nav>
      )}

      {selectedQuote && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 truncate text-[var(--muted)] max-w-md">
            <Quote className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span className="truncate">&ldquo;{selectedQuote}&rdquo;</span>
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`> "${selectedQuote}"\n> - @${post.authorHandle} ([[cite:${post.id}]])`).catch(() => {});
                setCopiedQuote(true);
                window.setTimeout(() => setCopiedQuote(false), 1600);
              }}
              className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              {copiedQuote ? "Copied" : "Copy Quote"}
            </button>
            {onSaveHighlight && (
              <button
                type="button"
                onClick={() => {
                  onSaveHighlight(selectedQuote);
                  setSavedHighlight(true);
                  window.setTimeout(() => setSavedHighlight(false), 1600);
                }}
                className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                {savedHighlight ? "Saved" : "Save Highlight"}
              </button>
            )}
            {canPostNote && onPostNoteWithQuote && (
              <button
                type="button"
                onClick={() => {
                  setNoteQuoteDraft(selectedQuote.slice(0, 280));
                  setSelectedQuote("");
                  noteInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  window.setTimeout(() => noteInputRef.current?.focus(), 250);
                }}
                className="rounded-lg border border-[var(--border)] px-2.5 py-1 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                Add Margin Note
              </button>
            )}
            {onCiteQuote && (
              <button
                type="button"
                onClick={() => {
                  const q = selectedQuote;
                  setSelectedQuote("");
                  onCiteQuote(post, q);
                }}
                className="rounded-lg bg-[var(--accent)] px-2.5 py-1 font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
              >
                Cite in Essay
              </button>
            )}
          </div>
        </div>
      )}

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
              {(citedPosts.length > 0 || citedByPosts.length > 0) && (
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                      <GitBranch className="h-4 w-4 text-[var(--accent)]" />
                      Citation Graph
                    </h2>
                    {post.citationBps ? (
                      <span className="font-mono text-xs text-[var(--accent)]">
                        {(post.citationBps / 100).toFixed(0)}% shared upstream
                      </span>
                    ) : null}
                  </div>
                  <ArticleCitationGraph
                    currentPost={post}
                    hop1Posts={citedPosts}
                    hop2Posts={hop2CitedPosts}
                    citedByPosts={citedByPosts}
                    onOpenPost={onOpenPost}
                  />
                </div>
              )}
              {citedPosts.length > 0 && (
                <div>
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

              {/* In-Article Perks Unlock Card */}
              {postPerks.length > 0 && (
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                      Collector Perks ({postPerks.length})
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      Unlocked by holding an edition
                    </span>
                  </div>
                  <div className="mt-3 space-y-2.5">
                    {postPerks.map((pk) => (
                      <div key={pk.id} className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-medium text-[var(--fg)]">{pk.title}</div>
                          <div className="text-[11px] text-[var(--muted)]">{pk.description}</div>
                        </div>
                        {onClaimPerk && (
                          <button
                            type="button"
                            disabled={claimingPerkId === pk.id}
                            onClick={async () => {
                              setClaimingPerkId(pk.id);
                              try {
                                await onClaimPerk(pk.id);
                              } finally {
                                setClaimingPerkId(null);
                              }
                            }}
                            className="rounded-lg bg-[var(--fg)] px-3 py-1.5 text-[11px] font-medium text-[var(--bg)] disabled:opacity-40 cursor-pointer"
                          >
                            {claimingPerkId === pk.id ? "Claiming..." : `Claim Perk (${pk.claimCount})`}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Share Card PNG, MD Badge, Export HTML, Print PDF & Floor Price */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const url = renderArticleShareCardDataUrl(post, author?.displayName || post.authorHandle);
                      if (url) setSharePreviewUrl(url);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Share Card PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(buildArticleMarkdownBadge(post, window.location.href)).catch(() => {});
                      setCopiedBadge(true);
                      window.setTimeout(() => setCopiedBadge(false), 1600);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedBadge ? "Copied Badge" : "Copy MD Badge"}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportArticleHtml(post, body, author?.displayName || post.authorHandle)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] px-2.5 py-1.5 font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / PDF
                  </button>
                </div>
                {floorPriceUgnot && floorPriceUgnot > 0 && onOpenMarket && (
                  <button
                    type="button"
                    onClick={onOpenMarket}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    <Tag className="h-3.5 w-3.5" />
                    Secondary Floor: {formatGnot(floorPriceUgnot)}
                  </button>
                )}
              </div>

              {/* Mirror-Style Permanent On-Chain Verification Footer */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="inline-flex items-center gap-2 font-semibold text-[var(--fg)]">
                    <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                    Verified On-Chain · Revision v{post.version || 1}
                  </span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setHistoryOpen(true)}
                      className="inline-flex items-center gap-1 font-mono text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <History className="h-3 w-3" />
                      History ({revisionList.length})
                    </button>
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

            {rootNotes.length > 0 && (
              <div className="mt-4 space-y-3">
                {rootNotes.map((n) => {
                  const replies = repliesByParent.get(n.id) || [];
                  const isPinned = (post.pinnedNoteId || 0) === n.id;
                  return (
                    <div
                      key={n.id}
                      className={`rounded-xl border bg-[var(--surface)] px-4 py-3 ${
                        isPinned
                          ? "border-[var(--accent)]/60"
                          : "border-[var(--border)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-xs text-[var(--muted)]">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[var(--fg)]">
                            {n.authorHandle ? `@${n.authorHandle}` : shortAddr(n.author)}
                          </span>
                          {isPinned && (
                            <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                              <Pin className="h-2.5 w-2.5" />
                              Pinned
                            </span>
                          )}
                          {memberSet.has(n.author) && (
                            <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg)]">
                              Member
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span>Block #{n.createdHeight}</span>
                          {isAuthor && onPinNote && (
                            <button
                              type="button"
                              disabled={pinningNoteId === n.id}
                              onClick={() => handlePinToggle(n.id)}
                              className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Pin className="h-2.5 w-2.5" />
                              {isPinned ? "Unpin" : "Pin"}
                            </button>
                          )}
                          {canPostNote && onReplyNote && (
                            <button
                              type="button"
                              onClick={() =>
                                setReplyTargetId(replyTargetId === n.id ? null : n.id)
                              }
                              className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2 py-0.5 text-[11px] text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                            >
                              <Reply className="h-2.5 w-2.5" />
                              Reply
                            </button>
                          )}
                        </div>
                      </div>
                      {n.quote && (
                        <blockquote className="mt-2 rounded-lg bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--muted)]">
                          &ldquo;{n.quote}&rdquo;
                        </blockquote>
                      )}
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg)]">
                        {n.body}
                      </p>

                      {replies.length > 0 && (
                        <div className="mt-3 space-y-2 border-t border-[var(--border)] pt-2.5 pl-4">
                          {replies.map((r) => (
                            <div key={r.id} className="text-xs">
                              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--muted)]">
                                <span className="font-semibold text-[var(--fg)]">
                                  {r.authorHandle
                                    ? `@${r.authorHandle}`
                                    : shortAddr(r.author)}
                                </span>
                                <span>Block #{r.createdHeight}</span>
                              </div>
                              <p className="mt-0.5 text-sm text-[var(--fg)]">{r.body}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {replyTargetId === n.id && (
                        <form
                          onSubmit={(e) => submitReply(n.id, e)}
                          className="mt-3 flex gap-2 border-t border-[var(--border)] pt-2.5"
                        >
                          <input
                            type="text"
                            value={replyDraft}
                            onChange={(e) => setReplyDraft(e.target.value)}
                            maxLength={400}
                            placeholder={`Reply to ${n.authorHandle ? `@${n.authorHandle}` : shortAddr(n.author)}...`}
                            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={submittingReply || !replyDraft.trim()}
                            className="rounded-lg bg-[var(--fg)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] disabled:opacity-40 cursor-pointer"
                          >
                            {submittingReply ? "Sending..." : "Send Reply"}
                          </button>
                        </form>
                      )}
                    </div>
                  );
                })}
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
                className="mt-4 space-y-2"
              >
                {noteQuoteDraft && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface-subtle)] px-3 py-1.5 text-xs text-[var(--muted)]">
                    <span className="truncate">Quoting: &ldquo;{noteQuoteDraft}&rdquo;</span>
                    <button
                      type="button"
                      onClick={() => setNoteQuoteDraft("")}
                      className="text-[var(--fg)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                <input
                  ref={noteInputRef}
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
                </div>
              </form>
            )}
          </section>

          {/* Floating Bottom Action Dock */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Revision History"
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                Revision History
              </h3>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close revision history"
                className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 divide-y divide-[var(--border)]">
              {[...revisionList].reverse().map((rev, idx, arr) => {
                const prev = arr[idx + 1];
                return (
                <div key={rev.version} className="py-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-semibold text-[var(--fg)]">Revision v{rev.version}</span>
                    <span className="text-[var(--muted)]">Block #{rev.updatedHeight.toLocaleString()}</span>
                  </div>
                  {rev.title && (
                    <div className="text-[var(--fg)]">
                      <span className="font-medium">Title:</span> {rev.title}
                      {prev?.title && prev.title !== rev.title && (
                        <span className="ml-2 text-[11px] text-[var(--muted)] line-through">{prev.title}</span>
                      )}
                    </div>
                  )}
                  {rev.summary && (
                    <div className="text-[var(--muted)]">
                      <span className="font-medium text-[var(--fg)]">Summary:</span> {rev.summary}
                    </div>
                  )}
                  {rev.contentHash && (
                    <div className="font-mono text-[11px] text-[var(--muted)] truncate">
                      SHA-256: {rev.contentHash}
                    </div>
                  )}
                  {rev.chainHash && (
                    <div className="font-mono text-[11px] text-[var(--muted)] truncate">
                      Chain: {rev.chainHash}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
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

      {sharePreviewUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setSharePreviewUrl(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Share Card Preview"
            className="w-full max-w-2xl rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                Social Share Card (1200x630)
              </h3>
              <button
                type="button"
                onClick={() => setSharePreviewUrl(null)}
                aria-label="Close share preview"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)]">
              <img src={sharePreviewUrl} alt="Article social share card preview" className="w-full h-auto block" />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSharePreviewUrl(null)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--fg)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => downloadArticleShareCardPng(post, author?.displayName || post.authorHandle)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download PNG
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
