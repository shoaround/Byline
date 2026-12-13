import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Award, BookOpen, Camera, Check, Coins, ExternalLink, Globe, ImagePlus, Pin, Sparkles, UserPlus, Users, VolumeX, X } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { formatGnot, shortAddr } from "@/lib/gno";
import {
  filterVisibleLinks,
  resizeImageFile,
  resolveProfileMedia,
  saveLocalProfileMedia,
  subscribeProfileMedia,
} from "@/lib/profileMedia";
import type { ArticlePost, ArticleSeries, CollectorEditionItem, CreatorProfile, FollowerEntry, TipEntry } from "@/types";

interface CreatorHubViewProps {
  creator: CreatorProfile;
  posts: ArticlePost[];
  tips: TipEntry[];
  series?: ArticleSeries[];
  collectedEditions?: CollectorEditionItem[];
  coAuthoredPosts?: ArticlePost[];
  gnowebUrl: string;
  isOwner?: boolean;
  isFollowing?: boolean;
  isActiveMember?: boolean;
  isMuted?: boolean;
  followBusy?: boolean;
  onBack: () => void;
  onEditProfile?: () => void;
  onToggleFollow?: () => void;
  onToggleMute?: () => void;
  onSubscribeCreator?: () => Promise<void>;
  onPinPost?: (postId: number) => Promise<void>;
  onLoadFollowers?: (handle: string) => Promise<FollowerEntry[]>;
  onOpenPost: (postId: number) => void;
  onQuickCollect: (post: ArticlePost) => void;
  onOpenTip: () => void;
}

function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const CreatorHubView: React.FC<CreatorHubViewProps> = ({
  creator,
  posts,
  tips,
  series = [],
  collectedEditions = [],
  coAuthoredPosts = [],
  gnowebUrl,
  isOwner = false,
  isFollowing = false,
  isActiveMember = false,
  isMuted = false,
  followBusy = false,
  onBack,
  onEditProfile,
  onToggleFollow,
  onToggleMute,
  onSubscribeCreator,
  onPinPost,
  onLoadFollowers,
  onOpenPost,
  onQuickCollect,
  onOpenTip,
}) => {
  const [tab, setTab] = useState<"articles" | "series" | "collected" | "coauthored" | "supporters">("articles");
  const [followersOpen, setFollowersOpen] = useState(false);
  const [followersList, setFollowersList] = useState<FollowerEntry[]>([]);
  const [followersLoading, setFollowersLoading] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [, setMediaTick] = useState(0);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return subscribeProfileMedia(() => setMediaTick((t) => t + 1));
  }, []);

  const media = resolveProfileMedia(creator.handle, creator.links);
  const visibleLinks = filterVisibleLinks(creator.links);

  const handleUploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 320, 320, 0.88);
      saveLocalProfileMedia(creator.handle, { avatarUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
    e.target.value = "";
  };

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file, 1400, 480, 0.85);
      saveLocalProfileMedia(creator.handle, { bannerUrl: dataUrl });
    } catch {
      // ignore invalid file
    }
    e.target.value = "";
  };

  return (
    <div className="mx-auto max-w-4xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-2 text-sm text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </button>

      {/* Creator Banner & Identity Card */}
      <section
        className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <div className="relative h-40 sm:h-48 w-full overflow-hidden bg-[var(--surface-subtle)]">
          {media.bannerUrl ? (
            <img
              src={media.bannerUrl}
              alt={`${creator.displayName} banner`}
              className="h-full w-full object-cover"
            />
          ) : (
            <ArticleCover slug={`hub-${creator.handle}`} title={creator.displayName} />
          )}
          {isOwner && (
            <>
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadBanner}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => bannerInputRef.current?.click()}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-xl bg-black/65 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm hover:bg-black/80 transition-colors cursor-pointer"
              >
                <ImagePlus className="h-3.5 w-3.5" />
                Change Banner
              </button>
            </>
          )}
        </div>

        <div className="px-6 pb-7 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="relative rounded-full ring-4 ring-[var(--surface)]">
              <CreatorAvatar
                handle={creator.handle}
                displayName={creator.displayName}
                links={creator.links}
                size="xl"
              />
              {isOwner && (
                <>
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAvatar}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    aria-label="Change profile photo"
                    title="Change profile photo"
                    className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[var(--surface)] bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-3">
              {isOwner && onEditProfile && (
                <button
                  type="button"
                  onClick={onEditProfile}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                >
                  Edit Profile
                </button>
              )}
              <a
                href={gnowebUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors"
              >
                gnoweb
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              {!isOwner && onToggleFollow && (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={onToggleFollow}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    isFollowing
                      ? "border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                  }`}
                >
                  {isFollowing ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
              {!isOwner && onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isMuted
                      ? "border-red-500/40 text-red-500"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  {isMuted ? "Muted" : "Mute"}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenTip}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.97] hover:opacity-95 cursor-pointer"
              >
                <Coins className="h-3.5 w-3.5" />
                Tip Creator
              </button>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="font-display text-3xl font-semibold text-[var(--fg)]">
              {creator.displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[var(--muted)]">
              <span className="text-[var(--accent)] font-medium">@{creator.handle}</span>
              <span>{shortAddr(creator.owner)}</span>
              <button
                type="button"
                onClick={async () => {
                  setFollowersOpen(true);
                  if (!onLoadFollowers) return;
                  setFollowersLoading(true);
                  try {
                    setFollowersList(await onLoadFollowers(creator.handle));
                  } finally {
                    setFollowersLoading(false);
                  }
                }}
                className="tabular-nums hover:text-[var(--accent)] cursor-pointer"
              >
                {creator.followerCount || 0} {(creator.followerCount || 0) === 1 ? "follower" : "followers"}
              </button>
              {(creator.memberCount || 0) > 0 && (
                <span className="tabular-nums">
                  {creator.memberCount} {creator.memberCount === 1 ? "member" : "members"}
                </span>
              )}
              <span className="text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalTipsUgnot + creator.totalSalesUgnot)} earned
              </span>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--fg-body)]">
              {creator.bio}
            </p>
          </div>

          {/* Membership / Season Pass */}
          {(creator.membershipPriceUgnot || 0) > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--fg)]">
                  <Award className="h-4 w-4 text-[var(--accent)]" />
                  {creator.membershipTitle || "Patron Pass"}
                </div>
                <div className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                  {formatGnot(creator.membershipPriceUgnot || 0)} / {creator.membershipDurationDays || 30} days · Unlocks Collector Notes &amp; Member perks
                </div>
              </div>
              {isActiveMember ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)]">
                  <Check className="h-3.5 w-3.5" />
                  Active Member
                </span>
              ) : (
                !isOwner &&
                onSubscribeCreator && (
                  <button
                    type="button"
                    disabled={subscribing}
                    onClick={async () => {
                      setSubscribing(true);
                      try {
                        await onSubscribeCreator();
                      } finally {
                        setSubscribing(false);
                      }
                    }}
                    className="rounded-xl bg-[var(--fg)] px-4 py-2 text-xs font-semibold text-[var(--bg)] hover:opacity-90 disabled:opacity-40 cursor-pointer"
                  >
                    {subscribing ? "Subscribing..." : `Subscribe (${formatGnot(creator.membershipPriceUgnot || 0)})`}
                  </button>
                )
              )}
            </div>
          )}

          {/* Bento Link-in-Bio Tiles */}
          {visibleLinks.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {visibleLinks.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 transition-colors hover:border-[var(--accent)]"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-1.5 text-sm font-medium text-[var(--fg)] truncate">
                      <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                      <span className="truncate">{link.label}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-[var(--muted)]">
                      {getDomain(link.url)}
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Tabs: Articles | Series | Collected | Co-Authored | Supporter Wall */}
      <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
        {(
          [
            { id: "articles", label: `Articles (${posts.length})` },
            { id: "series", label: `Series (${series.length})` },
            { id: "collected", label: `Collected (${collectedEditions.length})` },
            { id: "coauthored", label: `Co-Authored (${coAuthoredPosts.length})` },
            { id: "supporters", label: `Supporter Wall (${tips.length})` },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative rounded-xl px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                active ? "text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="creator-hub-tab"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[var(--surface)] border border-[var(--border)]"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === "articles" && (
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {posts.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              No published articles yet.
            </div>
          ) : (
            [...posts]
              .sort((a, b) => {
                if (a.id === creator.pinnedPostId) return -1;
                if (b.id === creator.pinnedPostId) return 1;
                return b.id - a.id;
              })
              .map((post) => {
                const isPinned = creator.pinnedPostId === post.id;
                return (
              <article
                key={post.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border bg-[var(--surface)] transition-shadow hover:shadow-[var(--shadow-md)] ${
                  isPinned ? "border-[var(--accent)]/60" : "border-[var(--border)]"
                }`}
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
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                        {post.title}
                      </h3>
                      {isPinned && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                          <Pin className="h-2.5 w-2.5" />
                          Pinned
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">{post.summary}</p>
                  </button>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                    <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                      <span className="font-medium text-[var(--fg)]">
                        {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                      </span>
                      {" / "}
                      {post.maxSupply > 0
                        ? `${post.mintedCount}/${post.maxSupply}`
                        : `${post.mintedCount} collected`}
                    </span>
                    <div className="flex items-center gap-2">
                      {isOwner && onPinPost && (
                        <button
                          type="button"
                          onClick={() => onPinPost(isPinned ? 0 : post.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          <Pin className="h-3 w-3" />
                          {isPinned ? "Unpin" : "Pin"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onQuickCollect(post)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Collect
                      </button>
                    </div>
                  </div>
                </div>
              </article>
                );
              })
          )}
        </div>
      )}

      {tab === "series" && (
        <div className="mt-6 space-y-4">
          {series.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              No series created yet.
            </div>
          ) : (
            series.map((s) => (
              <div
                key={s.slug}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                    <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                    {s.title}
                  </div>
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {s.postIds.length} {s.postIds.length === 1 ? "part" : "parts"}
                  </span>
                </div>
                {s.description && (
                  <p className="mt-1.5 text-sm text-[var(--muted)]">{s.description}</p>
                )}
                {s.postIds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {s.postIds.map((pid, idx) => {
                      const matched = posts.find((p) => p.id === pid);
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => onOpenPost(pid)}
                          className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                        >
                          Part {idx + 1}: {matched ? matched.title : `#${pid}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === "collected" && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {collectedEditions.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              No collected editions yet.
            </div>
          ) : (
            collectedEditions.map((item) => (
              <button
                key={item.edition.tokenId}
                type="button"
                onClick={() => onOpenPost(item.edition.postId)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-semibold text-[var(--fg)]">
                    {item.postTitle}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                    @{item.authorHandle} · Edition #{item.edition.serial} · Token #{item.edition.tokenId}
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              </button>
            ))
          )}
        </div>
      )}

      {tab === "coauthored" && (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {coAuthoredPosts.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
              No co-authored articles yet.
            </div>
          ) : (
            coAuthoredPosts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onOpenPost(p.id)}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left hover:border-[var(--accent)] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="truncate font-display text-base font-semibold text-[var(--fg)]">
                    {p.title}
                  </div>
                  <div className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                    Lead @{p.authorHandle} · {(p.coAuthorBps / 100).toFixed(0)}% co-author split
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              </button>
            ))
          )}
        </div>
      )}

      {tab === "supporters" && (
        <div className="mt-6 space-y-4">
          {tips.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="text-xs font-semibold text-[var(--fg)]">Top Supporters</div>
              <div className="mt-3 space-y-2">
                {Array.from(
                  tips.reduce((acc, t) => {
                    acc.set(t.sender, (acc.get(t.sender) || 0) + t.amountUgnot);
                    return acc;
                  }, new Map<string, number>()).entries()
                )
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([addr, total], idx) => (
                    <div key={addr} className="flex items-center justify-between font-mono text-xs">
                      <span className="text-[var(--fg)]">
                        #{idx + 1} · {shortAddr(addr)}
                      </span>
                      <span className="font-semibold text-[var(--accent)]">{formatGnot(total)}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tips.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
              <p className="text-sm text-[var(--muted)]">Be the first supporter on the wall.</p>
              {!isOwner && onToggleFollow && (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={onToggleFollow}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                    isFollowing
                      ? "border border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                  }`}
                >
                  {isFollowing ? <Check className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
              {!isOwner && onToggleMute && (
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    isMuted
                      ? "border-red-500/40 text-red-500"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  {isMuted ? "Muted" : "Mute"}
                </button>
              )}
              <button
                type="button"
                onClick={onOpenTip}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] cursor-pointer"
              >
                <Coins className="h-3.5 w-3.5" />
                Send a Tip
              </button>
            </div>
          ) : (
            tips.map((tip) => (
              <div
                key={tip.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {shortAddr(tip.sender)}
                  </span>
                  <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                    {formatGnot(tip.amountUgnot)}
                  </span>
                </div>
                {tip.message && (
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-body)]">
                    {tip.message}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      )}
      {followersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setFollowersOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Followers"
            className="max-h-[80vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                <Users className="h-4 w-4 text-[var(--accent)]" />
                Followers ({creator.followerCount || followersList.length})
              </h3>
              <button
                type="button"
                onClick={() => setFollowersOpen(false)}
                aria-label="Close followers modal"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">
              {followersLoading ? (
                <p className="py-6 text-center text-xs text-[var(--muted)]">Loading followers...</p>
              ) : followersList.length === 0 ? (
                <p className="py-6 text-center text-xs text-[var(--muted)]">No followers yet.</p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {followersList.map((f) => (
                    <div key={f.addr} className="flex items-center justify-between py-2.5 font-mono text-xs">
                      <span className="font-semibold text-[var(--fg)]">
                        {f.handle ? `@${f.handle}` : shortAddr(f.addr)}
                      </span>
                      <span className="text-[var(--muted)]">{shortAddr(f.addr)}</span>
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
