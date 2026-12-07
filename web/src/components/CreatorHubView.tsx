import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Camera, Coins, ExternalLink, Globe, ImagePlus, Sparkles } from "lucide-react";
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
import type { ArticlePost, CreatorProfile, TipEntry } from "@/types";

interface CreatorHubViewProps {
  creator: CreatorProfile;
  posts: ArticlePost[];
  tips: TipEntry[];
  gnowebUrl: string;
  isOwner?: boolean;
  onBack: () => void;
  onEditProfile?: () => void;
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
  gnowebUrl,
  isOwner = false,
  onBack,
  onEditProfile,
  onOpenPost,
  onQuickCollect,
  onOpenTip,
}) => {
  const [tab, setTab] = useState<"articles" | "supporters">("articles");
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
              <span className="text-[var(--fg)] tabular-nums">
                {formatGnot(creator.totalTipsUgnot + creator.totalSalesUgnot)} earned
              </span>
            </div>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--fg-body)]">
              {creator.bio}
            </p>
          </div>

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

      {/* Tabs: Articles | Supporter Wall */}
      <div className="mt-8 flex items-center gap-2 border-b border-[var(--border)] pb-3">
        {(
          [
            { id: "articles", label: `Articles (${posts.length})` },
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
            posts.map((post) => (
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
                    <h3 className="font-display text-xl font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">{post.summary}</p>
                  </button>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
                    <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
                      <span className="font-medium text-[var(--fg)]">
                        {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                      </span>
                      {" / "}
                      {post.maxSupply > 0
                        ? `${post.mintedCount}/${post.maxSupply}`
                        : `${post.mintedCount} collected`}
                    </span>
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
              </article>
            ))
          )}
        </div>
      )}

      {tab === "supporters" && (
        <div className="mt-6 space-y-3">
          {tips.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center">
              <p className="text-sm text-[var(--muted)]">Be the first supporter on the wall.</p>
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
    </div>
  );
};
