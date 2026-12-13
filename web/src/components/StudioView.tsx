import React, { useEffect, useRef, useState } from "react";
import MDEditor from "@uiw/react-md-editor";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Check, ChevronDown, Download, Eye, FileText, ImagePlus, Plus, Sparkles, Trash2, Upload, X } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { MarkdownView } from "@/components/MarkdownView";
import {
  resizeImageFile,
  resolveProfileMedia,
  saveLocalProfileMedia,
  subscribeProfileMedia,
} from "@/lib/profileMedia";
import { parseImportedMarkdown, type StoryDraft } from "@/lib/drafts";
import type { ArticlePost, ArticleSeries } from "@/types";

interface StudioViewProps {
  mode: "write" | "profile";
  hasExistingProfile?: boolean;
  onViewPublicProfile?: () => void;
  accountAddr: string;
  isDark: boolean;
  busy: boolean;
  allPosts: ArticlePost[];
  editingPost: ArticlePost | null;
  onCancelEdit: () => void;
  onSaveRevision: () => void;
  // Multi-draft state
  drafts: StoryDraft[];
  activeDraftId: string;
  draftSavedAt: number | null;
  onSelectDraft: (draft: StoryDraft) => void;
  onNewDraft: () => void;
  onDeleteDraft: (draftId: string) => void;
  onExportMarkdown: () => void;
  // Profile form state
  handleInput: string;
  setHandleInput: (v: string) => void;
  displayNameInput: string;
  setDisplayNameInput: (v: string) => void;
  bioInput: string;
  setBioInput: (v: string) => void;
  linksInput: string;
  setLinksInput: (v: string) => void;
  onSaveProfile: (e: React.FormEvent) => void;
  // Publish form state
  postTitle: string;
  setPostTitle: (v: string) => void;
  postSlug: string;
  setPostSlug: (v: string) => void;
  postSummary: string;
  setPostSummary: (v: string) => void;
  postBody: string;
  setPostBody: (v: string) => void;
  postTags: string;
  setPostTags: (v: string) => void;
  postPriceGnot: string;
  setPostPriceGnot: (v: string) => void;
  postMaxSupply: string;
  setPostMaxSupply: (v: string) => void;
  postMaxPerWallet: string;
  setPostMaxPerWallet: (v: string) => void;
  postCollectWindowHours: string;
  setPostCollectWindowHours: (v: string) => void;
  postCoverUrl?: string;
  setPostCoverUrl?: (v: string) => void;
  postSeriesSlug?: string;
  setPostSeriesSlug?: (v: string) => void;
  postMemberFree?: boolean;
  setPostMemberFree?: (v: boolean) => void;
  mySeries?: ArticleSeries[];
  postCoAuthor: string;
  setPostCoAuthor: (v: string) => void;
  postCoAuthorPct: string;
  setPostCoAuthorPct: (v: string) => void;
  citedPostIds: number[];
  setCitedPostIds: (ids: number[]) => void;
  citationPct: string;
  setCitationPct: (v: string) => void;
  onPublishPost: (e: React.FormEvent) => void;
}

const SOCIAL_PLATFORMS = [
  { id: "Website", label: "Website", prefix: "https://", placeholder: "https://yourdomain.com" },
  { id: "X (Twitter)", label: "X (Twitter)", prefix: "https://x.com/", placeholder: "https://x.com/username" },
  { id: "GitHub", label: "GitHub", prefix: "https://github.com/", placeholder: "https://github.com/username" },
  { id: "Discord", label: "Discord", prefix: "https://discord.gg/", placeholder: "https://discord.gg/invite" },
  { id: "LinkedIn", label: "LinkedIn", prefix: "https://linkedin.com/in/", placeholder: "https://linkedin.com/in/username" },
  { id: "YouTube", label: "YouTube", prefix: "https://youtube.com/@", placeholder: "https://youtube.com/@channel" },
  { id: "Instagram", label: "Instagram", prefix: "https://instagram.com/", placeholder: "https://instagram.com/username" },
  { id: "Telegram", label: "Telegram", prefix: "https://t.me/", placeholder: "https://t.me/username" },
  { id: "Farcaster", label: "Farcaster", prefix: "https://warpcast.com/", placeholder: "https://warpcast.com/username" },
] as const;

function detectPlatform(label: string, url: string): string {
  const byLabel = SOCIAL_PLATFORMS.find((p) => p.label.toLowerCase() === label.trim().toLowerCase());
  if (byLabel) return byLabel.id;
  const u = url.toLowerCase();
  if (u.includes("x.com") || u.includes("twitter.com")) return "X (Twitter)";
  if (u.includes("github.com")) return "GitHub";
  if (u.includes("discord.gg") || u.includes("discord.com")) return "Discord";
  if (u.includes("linkedin.com")) return "LinkedIn";
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "YouTube";
  if (u.includes("instagram.com")) return "Instagram";
  if (u.includes("t.me") || u.includes("telegram.me")) return "Telegram";
  if (u.includes("warpcast.com") || u.includes("farcaster")) return "Farcaster";
  return "Website";
}

export const StudioView: React.FC<StudioViewProps> = ({
  mode,
  hasExistingProfile = false,
  onViewPublicProfile,
  accountAddr,
  isDark,
  busy,
  allPosts,
  editingPost,
  onCancelEdit,
  onSaveRevision,
  drafts,
  activeDraftId,
  draftSavedAt,
  onSelectDraft,
  onNewDraft,
  onDeleteDraft,
  onExportMarkdown,
  handleInput,
  setHandleInput,
  displayNameInput,
  setDisplayNameInput,
  bioInput,
  setBioInput,
  linksInput,
  setLinksInput,
  onSaveProfile,
  postTitle,
  setPostTitle,
  postSlug,
  setPostSlug,
  postSummary,
  setPostSummary,
  postBody,
  setPostBody,
  postTags,
  setPostTags,
  postPriceGnot,
  setPostPriceGnot,
  postMaxSupply,
  setPostMaxSupply,
  postMaxPerWallet,
  setPostMaxPerWallet,
  postCollectWindowHours,
  setPostCollectWindowHours,
  postCoverUrl = "",
  setPostCoverUrl,
  postSeriesSlug = "",
  setPostSeriesSlug,
  postMemberFree = false,
  setPostMemberFree,
  mySeries = [],
  postCoAuthor,
  setPostCoAuthor,
  postCoAuthorPct,
  setPostCoAuthorPct,
  citedPostIds,
  setCitedPostIds,
  citationPct,
  setCitationPct,
  onPublishPost,
}) => {
  const [previewMode, setPreviewMode] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [draftsMenuOpen, setDraftsMenuOpen] = useState(false);
  const [, setMediaTick] = useState(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const mdImportInputRef = useRef<HTMLInputElement>(null);

  const wordCount = postBody.trim() ? postBody.trim().split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));

  const handleImportMarkdownFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      if (!text.trim()) return;
      const parsed = parseImportedMarkdown(text);
      if (parsed.title) setPostTitle(parsed.title);
      if (parsed.summary) setPostSummary(parsed.summary);
      if (parsed.tags) setPostTags(parsed.tags);
      setPostBody(parsed.body);
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    return subscribeProfileMedia(() => setMediaTick((t) => t + 1));
  }, []);

  const activeHandle = handleInput.trim().toLowerCase() || "you";
  const currentMedia = resolveProfileMedia(activeHandle);

  // Structured social links editor backed by `linksInput` ("Platform|https://url" per line)
  const [addPlatform, setAddPlatform] = useState<string>("X (Twitter)");

  const parsedLinks = (() => {
    const rows = linksInput
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const idx = line.indexOf("|");
        const rawLabel = idx >= 0 ? line.slice(0, idx) : "";
        const rawUrl = idx >= 0 ? line.slice(idx + 1) : line;
        return { label: detectPlatform(rawLabel, rawUrl), url: rawUrl };
      });
    return rows;
  })();

  const syncLinks = (rows: Array<{ label: string; url: string }>) => {
    const serialized = rows
      .map((r) => `${r.label.replace(/\|/g, "")}|${r.url.trim()}`)
      .join("\n");
    setLinksInput(serialized);
  };

  const updateLinkPlatform = (index: number, nextPlatformId: string) => {
    const preset = SOCIAL_PLATFORMS.find((p) => p.id === nextPlatformId) || SOCIAL_PLATFORMS[0];
    const next = parsedLinks.map((row, i) => {
      if (i !== index) return row;
      const oldPreset = SOCIAL_PLATFORMS.find((p) => p.id === row.label);
      const isDefaultOrEmpty = !row.url.trim() || (oldPreset && row.url.trim() === oldPreset.prefix);
      return {
        label: preset.label,
        url: isDefaultOrEmpty ? preset.prefix : row.url,
      };
    });
    syncLinks(next);
  };

  const updateLinkUrl = (index: number, value: string) => {
    const next = parsedLinks.map((row, i) => (i === index ? { ...row, url: value } : row));
    syncLinks(next);
  };

  const addLinkRow = () => {
    const preset = SOCIAL_PLATFORMS.find((p) => p.id === addPlatform) || SOCIAL_PLATFORMS[0];
    syncLinks([...parsedLinks, { label: preset.label, url: preset.prefix }]);
  };

  const removeLinkRow = (index: number) => {
    const next = parsedLinks.filter((_, i) => i !== index);
    syncLinks(next);
  };

  const onPickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 320, 320, 0.88);
      saveLocalProfileMedia(activeHandle, { avatarUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
    e.target.value = "";
  };

  const onPickBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 1400, 480, 0.85);
      saveLocalProfileMedia(activeHandle, { bannerUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
    e.target.value = "";
  };

  const handlePublishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPublishOpen(false);
    onPublishPost(e);
  };

  if (mode === "profile") {
    return (
      <form
        onSubmit={onSaveProfile}
        className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
              Creator Profile
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Customize your profile photo, banner, @handle, and social links.
            </p>
          </div>
          {hasExistingProfile && onViewPublicProfile && (
            <button
              type="button"
              onClick={onViewPublicProfile}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
            >
              View @{activeHandle} →
            </button>
          )}
        </div>

        {/* Fixed Banner & Profile Photo Picker (zero overlap) */}
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
          <div className="relative h-32 w-full overflow-hidden bg-[var(--surface-subtle)]">
            {currentMedia.bannerUrl ? (
              <img
                src={currentMedia.bannerUrl}
                alt="Profile banner preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <ArticleCover slug={`hub-${activeHandle}`} title={displayNameInput || activeHandle} />
            )}
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              onChange={onPickBanner}
              className="hidden"
            />
            <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Upload Banner
              </button>
              {currentMedia.bannerUrl && (
                <button
                  type="button"
                  onClick={() => saveLocalProfileMedia(activeHandle, { bannerUrl: "" })}
                  title="Reset banner"
                  className="rounded-lg bg-black/65 p-1.5 text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 px-4 pt-3 pb-4">
            <div className="flex items-center gap-3.5">
              <div className="-mt-11 shrink-0 relative rounded-full ring-4 ring-[var(--bg)] bg-[var(--bg)]">
                <CreatorAvatar
                  handle={activeHandle}
                  displayName={displayNameInput || activeHandle}
                  size="lg"
                />
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={onPickAvatar}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  title="Upload profile photo"
                  className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--bg)] bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 cursor-pointer"
                >
                  <Camera className="h-3 w-3" />
                </button>
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--fg)]">
                  Profile Photo &amp; Banner
                </div>
                <div className="text-[11px] text-[var(--muted)]">
                  JPG, PNG, or WebP · updates instantly
                </div>
              </div>
            </div>
            {currentMedia.avatarUrl && (
              <button
                type="button"
                onClick={() => saveLocalProfileMedia(activeHandle, { avatarUrl: "" })}
                className="text-xs text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                Reset PP
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Handle
            </label>
            <input
              type="text"
              placeholder="yourhandle"
              value={handleInput}
              disabled={hasExistingProfile}
              onChange={(e) => setHandleInput(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
            />
            {hasExistingProfile && (
              <div className="mt-1 text-[11px] text-[var(--muted)]">
                Handle is permanent once registered on-chain.
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              placeholder="Your Name"
              value={displayNameInput}
              onChange={(e) => setDisplayNameInput(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">Bio</label>
          <textarea
            rows={3}
            maxLength={280}
            placeholder="What are you building or writing about?"
            value={bioInput}
            onChange={(e) => setBioInput(e.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-medium text-[var(--muted)]">Social Links</label>
            <div className="flex items-center gap-1.5">
              <select
                value={addPlatform}
                onChange={(e) => setAddPlatform(e.target.value)}
                aria-label="Choose social platform"
                className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
              >
                {SOCIAL_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addLinkRow}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          {parsedLinks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)] px-4 py-4 text-center text-xs text-[var(--muted)]">
              Choose a social platform above and click Add.
            </div>
          ) : (
            <div className="space-y-2.5">
              {parsedLinks.map((row, idx) => {
                const preset = SOCIAL_PLATFORMS.find((p) => p.id === row.label) || SOCIAL_PLATFORMS[0];
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={preset.id}
                      onChange={(e) => updateLinkPlatform(idx, e.target.value)}
                      className="w-[140px] shrink-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-xs font-medium text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none cursor-pointer"
                    >
                      {SOCIAL_PLATFORMS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="url"
                      placeholder={preset.placeholder}
                      value={row.url}
                      onChange={(e) => updateLinkUrl(idx, e.target.value)}
                      className="flex-1 min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/55 focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeLinkRow(idx)}
                      aria-label="Remove link"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--error)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          <Check className="h-4 w-4" />
          Save Profile
        </button>
      </form>
    );
  }

  // Medium-Style Distraction-Free Writing Canvas (80% desktop width)
  return (
    <div className="mx-auto w-full pb-20">
      {/* Medium-style Minimal Writing Top Bar */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="flex items-center gap-2.5 text-xs text-[var(--muted)]">
          {editingPost ? (
            <>
              <span className="font-mono font-semibold text-[var(--accent)]">
                Editing #{editingPost.id} (v{editingPost.version ?? 1} {"->"} v{(editingPost.version ?? 1) + 1})
              </span>
              <span>·</span>
              <span>On-chain revision</span>
            </>
          ) : (
            <>
              <span className="font-mono text-[var(--fg)]">Draft in @{activeHandle}</span>
              <span>·</span>
              <span>
                {draftSavedAt
                  ? `Saved ${new Date(draftSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : "Auto-save ready"}
              </span>
              {wordCount > 0 && (
                <>
                  <span>·</span>
                  <span className="font-mono">
                    {wordCount} {wordCount === 1 ? "word" : "words"} · {readingMinutes} min read
                  </span>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!editingPost && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDraftsMenuOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-[var(--muted)]" />
                Drafts ({drafts.length})
                <ChevronDown className="h-3 w-3 text-[var(--muted)]" />
              </button>

              {draftsMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setDraftsMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl z-40">
                    <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
                      <span className="text-xs font-semibold text-[var(--fg)]">Saved Drafts</span>
                      <button
                        type="button"
                        onClick={() => {
                          onNewDraft();
                          setDraftsMenuOpen(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--accent)] hover:opacity-90 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        New Draft
                      </button>
                    </div>
                    {drafts.length === 0 ? (
                      <div className="px-3.5 py-4 text-center text-xs text-[var(--muted)]">
                        Start typing to auto-save your first draft.
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto py-1">
                        {drafts.map((d) => {
                          const isCurrent = d.id === activeDraftId;
                          return (
                            <div
                              key={d.id}
                              className={`flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors ${
                                isCurrent ? "bg-[var(--surface-subtle)]" : "hover:bg-[var(--surface-subtle)]/60"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectDraft(d);
                                  setDraftsMenuOpen(false);
                                }}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="truncate font-medium text-[var(--fg)]">
                                  {d.title || "Untitled draft"}
                                </div>
                                <div className="text-[11px] text-[var(--muted)]">
                                  {new Date(d.updatedAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                  {isCurrent ? " · Active" : ""}
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteDraft(d.id)}
                                aria-label="Delete draft"
                                className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--bg)] hover:text-red-500 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {!editingPost && (
            <>
              <input
                ref={mdImportInputRef}
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                className="hidden"
                onChange={handleImportMarkdownFile}
              />
              <button
                type="button"
                onClick={() => mdImportInputRef.current?.click()}
                title="Import Markdown (.md)"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span className="hidden sm:inline">Import .md</span>
              </button>
              <button
                type="button"
                onClick={onExportMarkdown}
                title="Export Markdown (.md)"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[var(--muted)]" />
                <span className="hidden sm:inline">Export .md</span>
              </button>
            </>
          )}

          {editingPost && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              Cancel Edit
            </button>
          )}

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--border-strong)] cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" />
            {previewMode ? "Edit" : "Preview"}
          </button>

          {editingPost ? (
            <button
              type="button"
              disabled={busy}
              onClick={onSaveRevision}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              Save Revision
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPublishOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
            >
              Publish
            </button>
          )}
        </div>
      </div>

      {/* Centered Medium-Style Writing Canvas */}
      <div className="space-y-4">
        <input
          type="text"
          placeholder="Title"
          value={postTitle}
          onChange={(e) => setPostTitle(e.target.value)}
          className="w-full bg-transparent font-display text-4xl sm:text-[42px] font-bold leading-tight tracking-tight text-[var(--fg)] placeholder:text-[var(--muted)]/40 focus:outline-none"
        />
        <input
          type="text"
          maxLength={240}
          placeholder="Tell your story in one line..."
          value={postSummary}
          onChange={(e) => setPostSummary(e.target.value)}
          className="w-full bg-transparent text-lg sm:text-xl text-[var(--muted)] placeholder:text-[var(--muted)]/40 focus:outline-none"
        />

        <div className="pt-4" data-color-mode={isDark ? "dark" : "light"}>
          {previewMode ? (
            <div className="min-h-[420px] border-t border-[var(--border)] pt-6">
              <MarkdownView content={postBody} />
            </div>
          ) : (
            <div className="byline-md-editor overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <MDEditor
                value={postBody}
                onChange={(val) => setPostBody(val || "")}
                preview="edit"
                height={560}
                visibleDragbar={false}
                textareaProps={{
                  placeholder: "Write your story in Markdown...",
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Publish Edition Modal (appears ONLY when clicking Publish) */}
      <AnimatePresence>
        {publishOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
            onClick={() => setPublishOpen(false)}
          >
            <motion.form
              onSubmit={handlePublishSubmit}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-1">
                <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                  Publish Story
                </h2>
                <button
                  type="button"
                  onClick={() => setPublishOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                <EditionCardPreview
                  tokenId={1}
                  title={postTitle || "Untitled Edition"}
                  authorHandle={handleInput.trim().toLowerCase() || "yourhandle"}
                  slug={postSlug.trim().toLowerCase() || "untitled-edition"}
                  serial={1}
                  maxSupply={Math.max(0, Number(postMaxSupply || "0"))}
                  priceUgnot={Math.max(0, Math.round(Number(postPriceGnot || "0") * 1_000_000))}
                  collectorAddr={accountAddr}
                  blockHeight={142720}
                  dark={isDark}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Price (GNOT)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={postPriceGnot}
                    onChange={(e) => setPostPriceGnot(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Max Supply (0 = Open)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={postMaxSupply}
                    onChange={(e) => setPostMaxSupply(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Max Per Wallet (0 = Unlimited)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={postMaxPerWallet}
                    onChange={(e) => setPostMaxPerWallet(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Collect Window
                  </label>
                  <select
                    value={postCollectWindowHours}
                    onChange={(e) => setPostCollectWindowHours(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="0">Open forever</option>
                    <option value="24">24 hours</option>
                    <option value="72">72 hours</option>
                    <option value="168">7 days</option>
                    <option value="720">30 days</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Slug
                  </label>
                  <input
                    type="text"
                    placeholder="my-essay"
                    value={postSlug}
                    onChange={(e) => setPostSlug(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Co-Author Split %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={postCoAuthorPct}
                    onChange={(e) => setPostCoAuthorPct(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              {Number(postCoAuthorPct) > 0 && (
                <div>
                  <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                    Co-Author Gno Address
                  </label>
                  <input
                    type="text"
                    placeholder="g1..."
                    value={postCoAuthor}
                    onChange={(e) => setPostCoAuthor(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={postTags}
                  onChange={(e) => setPostTags(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {(setPostCoverUrl || setPostSeriesSlug || setPostMemberFree) && (
                <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
                  {setPostCoverUrl && (
                    <div>
                      <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                        Cover Image URL (optional https://)
                      </label>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/..."
                        value={postCoverUrl}
                        onChange={(e) => setPostCoverUrl(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 items-center">
                    {setPostSeriesSlug && mySeries.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                          Assign Series
                        </label>
                        <select
                          value={postSeriesSlug}
                          onChange={(e) => setPostSeriesSlug(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        >
                          <option value="">None</option>
                          {mySeries.map((s) => (
                            <option key={s.slug} value={s.slug}>
                              {s.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    {setPostMemberFree && (
                      <label className="inline-flex items-center gap-2 text-xs text-[var(--fg)] cursor-pointer pt-4">
                        <input
                          type="checkbox"
                          checked={postMemberFree}
                          onChange={(e) => setPostMemberFree(e.target.checked)}
                          className="rounded border-[var(--border)]"
                        />
                        Free for Active Members
                      </label>
                    )}
                  </div>
                </div>
              )}

              {allPosts.length > 0 && (
                <div className="space-y-2 border-t border-[var(--border)] pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[var(--muted)]">
                      Cite Upstream Essays (optional · {citedPostIds.length} selected)
                    </label>
                    {citedPostIds.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[var(--muted)]">Royalty %</span>
                        <input
                          type="number"
                          min="0"
                          max="20"
                          value={citationPct}
                          onChange={(e) => setCitationPct(e.target.value)}
                          className="w-14 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                  <div className="max-h-28 space-y-1 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5">
                    {allPosts.slice(0, 20).map((p) => {
                      const active = citedPostIds.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setCitedPostIds(
                              active
                                ? citedPostIds.filter((x) => x !== p.id)
                                : [...citedPostIds, p.id]
                            )
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--accent-soft)] text-[var(--fg)]"
                              : "text-[var(--muted)] hover:bg-[var(--surface)]"
                          }`}
                        >
                          <span className="truncate">
                            #{p.id} · {p.title} (@{p.authorHandle})
                          </span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Publish &amp; Mint Edition
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
