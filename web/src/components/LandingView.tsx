import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArticleCover } from "@/components/ArticleCover";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { GnotIcon } from "@/components/GnotIcon";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, CreatorProfile } from "@/types";

interface LandingViewProps {
  posts: ArticlePost[];
  creators: CreatorProfile[];
  isDark: boolean;
  gnowebUrl: string;
  onExplore: () => void;
  onStartWriting: () => void;
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onQuickCollect: (post: ArticlePost) => void;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const FAQ_ITEMS = [
  {
    q: "Does Byline take a cut from tips or sales?",
    a: "No. Every tip and edition sale goes directly to you with zero platform fee.",
  },
  {
    q: "How do co-author and reader splits work?",
    a: "Set a co-author share up to 50% when you publish. Readers who share your link earn 5% on paid collects automatically.",
  },
  {
    q: "Do I own my writing and profile?",
    a: "Yes. Your handle, links, and published editions belong to your wallet and stay permanently accessible.",
  },
  {
    q: "Can readers collect free articles too?",
    a: "Yes. Set the price to 0 for free open editions, or add a price and supply cap for limited drops.",
  },
];

export const LandingView: React.FC<LandingViewProps> = ({
  posts,
  creators,
  isDark,
  onExplore,
  onStartWriting,
  onOpenPost,
  onOpenCreator,
  onQuickCollect,
}) => {
  const [heroIdx, setHeroIdx] = useState(0);
  const [simPrice, setSimPrice] = useState(2);
  const [simCoAuthorPct, setSimCoAuthorPct] = useState(20);
  const [simHasReferrer, setSimHasReferrer] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const heroPost = posts[heroIdx] || posts[0];
  const heroCreator =
    creators.find((c) => c.handle === heroPost?.authorHandle) || creators[0];

  const totalUgnot = Math.round(simPrice * 1_000_000);
  const refUgnot = simHasReferrer ? Math.floor((totalUgnot * 500) / 10000) : 0;
  const afterRef = totalUgnot - refUgnot;
  const coUgnot = Math.floor((afterRef * (simCoAuthorPct * 100)) / 10000);
  const authorUgnot = afterRef - coUgnot;

  const authorPctBar = totalUgnot > 0 ? (authorUgnot / totalUgnot) * 100 : 100;
  const coPctBar = totalUgnot > 0 ? (coUgnot / totalUgnot) * 100 : 0;
  const refPctBar = totalUgnot > 0 ? (refUgnot / totalUgnot) * 100 : 0;

  return (
    <div className="space-y-28 pb-20">
      {/* 1. Hero */}
      <section className="grid grid-cols-1 items-center gap-12 pt-4 lg:grid-cols-12 lg:pt-8">
        <div className="lg:col-span-6">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: EASE_OUT }}
            className="font-display text-5xl font-semibold tracking-tight text-[var(--fg)] sm:text-6xl leading-[1.05]"
          >
            Publish, share, get paid directly.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
            className="mt-6 max-w-lg text-lg leading-relaxed text-[var(--muted)]"
          >
            Your links, writing, and tip jar in one place. Readers collect your work and support
            you with zero platform cut.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <button
              type="button"
              onClick={onStartWriting}
              className="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 cursor-pointer"
            >
              Launch Your Hub
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-3 text-sm font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              Explore Feed
            </button>
          </motion.div>
        </div>

        {/* Interactive Edition Preview */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.15, ease: EASE_OUT }}
          className="lg:col-span-6"
        >
          <div
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
            style={{ boxShadow: "var(--shadow-md)" }}
          >
            {posts.length > 1 && (
              <div className="mb-3 flex items-center justify-end gap-1.5">
                {posts.slice(0, 3).map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setHeroIdx(idx)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] transition-colors cursor-pointer ${
                      heroIdx === idx
                        ? "bg-[var(--fg)] text-[var(--bg)] font-medium"
                        : "bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    0{idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-[var(--border)]">
              <AnimatePresence mode="wait">
                {heroPost && (
                  <motion.div
                    key={heroPost.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: EASE_OUT }}
                  >
                    <EditionCardPreview
                      tokenId={heroPost.mintedCount + 1}
                      title={heroPost.title}
                      authorHandle={heroPost.authorHandle}
                      slug={heroPost.slug}
                      serial={heroPost.mintedCount + 1}
                      maxSupply={heroPost.maxSupply}
                      priceUgnot={heroPost.priceUgnot}
                      collectorAddr="g1dmt3sa5ucvecxuhf3j6ne5r0e3z4x7h6c03xc0"
                      blockHeight={heroPost.createdHeight}
                      dark={isDark}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {heroCreator && heroPost && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 px-1">
                <button
                  type="button"
                  onClick={() => onOpenCreator(heroCreator.handle)}
                  className="flex items-center gap-2.5 text-left cursor-pointer group"
                >
                  <CreatorAvatar
                    handle={heroCreator.handle}
                    displayName={heroCreator.displayName}
                    size="sm"
                  />
                  <div>
                    <div className="text-xs font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                      {heroCreator.displayName}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--muted)]">
                      @{heroCreator.handle} /{" "}
                      {heroPost.priceUgnot > 0 ? formatGnot(heroPost.priceUgnot) : "Free"}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenPost(heroPost.id)}
                    className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                  >
                    Read
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickCollect(heroPost)}
                    className="rounded-xl bg-[var(--fg)] px-4 py-2 text-xs font-medium text-[var(--bg)] hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    Collect
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </section>

      {/* 2. Three Core Pillars */}
      <section className="border-t border-[var(--border)] pt-16">
        <motion.h2
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, ease: EASE_OUT }}
          className="max-w-xl font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl"
        >
          Everything a creator needs in one home.
        </motion.h2>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {[
            {
              num: "01",
              title: "One link for everything",
              body: "Claim your @handle, organize your links cleanly, and receive direct tips on your supporter wall.",
            },
            {
              num: "02",
              title: "Collectible writing",
              body: "Turn any essay or note into a limited or open edition readers can collect and keep forever.",
            },
            {
              num: "03",
              title: "Automatic splits",
              body: "Share revenue with co-authors and readers who spread your work. Instant payouts, zero fees.",
            },
          ].map((item, idx) => (
            <motion.div
              key={item.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT }}
              className="border-t border-[var(--border-strong)] pt-6"
            >
              <div className="font-mono text-xs text-[var(--accent)]">{item.num}</div>
              <h3 className="mt-3 font-display text-2xl font-semibold text-[var(--fg)]">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{item.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Payout Simulator */}
      <motion.section
        initial={{ opacity: 0, y: 22 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: EASE_OUT }}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
              See how every collect pays out.
            </h2>

            <div className="mt-6 space-y-5">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
                  <span>Edition Price</span>
                  <span className="font-mono font-semibold text-[var(--fg)] tabular-nums">
                    {simPrice} GNOT
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[0.5, 2, 5, 10].map((price) => (
                    <button
                      key={price}
                      type="button"
                      onClick={() => setSimPrice(price)}
                      className={`rounded-xl border py-2 font-mono text-xs transition-colors cursor-pointer ${
                        simPrice === price
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)] font-semibold"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      {price} GNOT
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--muted)]">
                  <span>Co-Author Share</span>
                  <span className="font-mono font-semibold text-[var(--fg)] tabular-nums">
                    {simCoAuthorPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  step={5}
                  value={simCoAuthorPct}
                  onChange={(e) => setSimCoAuthorPct(Number(e.target.value))}
                  className="w-full accent-[var(--accent)] cursor-pointer"
                />
              </div>

              <label className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-xs cursor-pointer">
                <span className="text-[var(--fg)]">5% Reader Referral Reward</span>
                <input
                  type="checkbox"
                  checked={simHasReferrer}
                  onChange={(e) => setSimHasReferrer(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent)] cursor-pointer"
                />
              </label>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div className="h-4 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] flex">
              <motion.div
                animate={{ width: `${authorPctBar}%` }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="h-full bg-[var(--accent)]"
              />
              <motion.div
                animate={{ width: `${coPctBar}%` }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="h-full bg-[var(--fg)]"
              />
              <motion.div
                animate={{ width: `${refPctBar}%` }}
                transition={{ duration: 0.35, ease: EASE_OUT }}
                className="h-full bg-[var(--muted)]"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="text-xs text-[var(--muted)]">Author</div>
                <div className="mt-2 flex items-center gap-2 font-mono text-xl font-semibold text-[var(--accent)] tabular-nums">
                  <GnotIcon size={18} />
                  <span>{formatGnot(authorUgnot)}</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {authorPctBar.toFixed(1)}%
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="text-xs text-[var(--muted)]">Co-Author</div>
                <div className="mt-2 flex items-center gap-2 font-mono text-xl font-semibold text-[var(--fg)] tabular-nums">
                  <GnotIcon size={18} />
                  <span>{formatGnot(coUgnot)}</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {coPctBar.toFixed(1)}%
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="text-xs text-[var(--muted)]">Referrer</div>
                <div className="mt-2 flex items-center gap-2 font-mono text-xl font-semibold text-[var(--fg)] tabular-nums">
                  <GnotIcon size={18} />
                  <span>{formatGnot(refUgnot)}</span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-[var(--muted)] tabular-nums">
                  {refPctBar.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border)] pt-4 font-mono text-xs text-[var(--muted)]">
              <span>Platform Fee</span>
              <span className="font-semibold text-[var(--fg)]">0%</span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* 4. Four Simple Steps (Rich Editorial Ornaments + Mini Visual Previews, Zero Generic Icons) */}
      <section className="border-t border-[var(--border)] pt-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <motion.h2
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl"
          >
            Start in four steps.
          </motion.h2>
          <div className="hidden sm:flex items-center gap-2 font-mono text-xs text-[var(--muted)]">
            <span>01</span>
            <span className="h-px w-8 bg-[var(--border-strong)]" />
            <span>02</span>
            <span className="h-px w-8 bg-[var(--border-strong)]" />
            <span>03</span>
            <span className="h-px w-8 bg-[var(--border-strong)]" />
            <span className="text-[var(--accent)] font-semibold">04</span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: "01",
              title: "Connect wallet",
              desc: "Sign in with Adena. No email or password needed.",
              ornament: (
                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-col justify-between">
                  <svg
                    viewBox="0 0 220 90"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
                    aria-hidden="true"
                  >
                    <circle cx="185" cy="18" r="52" fill="none" stroke="var(--accent)" strokeWidth="1" />
                    <circle cx="185" cy="18" r="32" fill="none" stroke="var(--fg)" strokeWidth="1" strokeDasharray="3 3" />
                  </svg>
                  <div className="relative z-10 flex items-center justify-between font-mono text-[10px] text-[var(--muted)]">
                    <span>SESSION</span>
                    <span className="text-[var(--accent)] font-semibold">READY</span>
                  </div>
                  <div className="relative z-10 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 font-mono text-[11px] text-[var(--fg)] transition-transform duration-300 group-hover:translate-x-1">
                    g1dmt3...03xc0
                  </div>
                </div>
              ),
            },
            {
              step: "02",
              title: "Claim @handle",
              desc: "Set your bio and links for your personal hub.",
              ornament: (
                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-col justify-between">
                  <svg
                    viewBox="0 0 220 90"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                    aria-hidden="true"
                  >
                    <path d="M 0 68 Q 70 20 140 58 T 220 26" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                  </svg>
                  <div className="relative z-10 inline-flex w-fit items-center rounded-md bg-[var(--fg)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--bg)]">
                    @yourname
                  </div>
                  <div className="relative z-10 grid grid-cols-2 gap-1.5">
                    <div className="h-6 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 flex items-center font-mono text-[9px] text-[var(--muted)] transition-transform duration-300 group-hover:-translate-y-0.5">
                      byline.press
                    </div>
                    <div className="h-6 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 flex items-center font-mono text-[9px] text-[var(--muted)] transition-transform duration-300 delay-75 group-hover:-translate-y-0.5">
                      x.com/handle
                    </div>
                  </div>
                </div>
              ),
            },
            {
              step: "03",
              title: "Write & price",
              desc: "Publish free or limited editions with optional splits.",
              ornament: (
                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="h-2.5 w-3/4 rounded-sm bg-[var(--fg)] opacity-85 transition-all duration-300 group-hover:w-5/6" />
                    <div className="h-1.5 w-full rounded-sm bg-[var(--muted)] opacity-30" />
                    <div className="h-1.5 w-2/3 rounded-sm bg-[var(--muted)] opacity-30" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 font-mono text-[10px]">
                    <span className="font-semibold text-[var(--accent)]">1.5 GNOT</span>
                    <span className="text-[var(--muted)]">CAP 50</span>
                  </div>
                </div>
              ),
            },
            {
              step: "04",
              title: "Earn directly",
              desc: "Collect tips and sales straight to your wallet.",
              ornament: (
                <div className="relative h-28 w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[var(--muted)]">PAYOUT</span>
                    <span className="font-semibold text-[var(--accent)]">+5.5 GNOT</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] flex">
                      <div className="h-full w-3/4 bg-[var(--accent)] transition-all duration-300 group-hover:w-4/5" />
                      <div className="h-full w-1/4 bg-[var(--fg)]" />
                    </div>
                    <div className="flex justify-between font-mono text-[9px] text-[var(--muted)]">
                      <span>Author 80%</span>
                      <span>Fee 0%</span>
                    </div>
                  </div>
                </div>
              ),
            },
          ].map((s, idx) => (
            <motion.div
              key={s.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT }}
              className="group relative overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]"
              style={{ boxShadow: "var(--shadow-sm)" }}
            >
              {/* Oversized editorial step numeral watermark */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-3 right-3 font-display text-7xl font-bold tracking-tighter text-[var(--fg)] opacity-[0.045] transition-opacity duration-300 group-hover:opacity-[0.09] select-none"
              >
                {s.step}
              </span>

              {/* Visual Ornament Preview */}
              {s.ornament}

              <div className="mt-5 flex items-baseline gap-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                  {s.step}
                </span>
                <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                  {s.title}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 5. Featured Editions & Creators */}
      {posts.length > 0 && (
        <section className="border-t border-[var(--border)] pt-16">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
              Featured Editions
            </h2>
            <button
              type="button"
              onClick={onExplore}
              className="text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Browse all
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {posts.slice(0, 3).map((post, idx) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT }}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-transform duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-md)]"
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
                    className="transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </button>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <button
                    type="button"
                    onClick={() => onOpenPost(post.id)}
                    className="text-left cursor-pointer"
                  >
                    <div className="font-mono text-xs text-[var(--accent)]">
                      @{post.authorHandle}
                    </div>
                    <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                      {post.title}
                    </h3>
                    <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">{post.summary}</p>
                  </button>
                  <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4 font-mono text-xs text-[var(--muted)] tabular-nums">
                    <span className="font-medium text-[var(--fg)]">
                      {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"}
                    </span>
                    <span>
                      {post.maxSupply > 0
                        ? `${post.mintedCount}/${post.maxSupply}`
                        : `${post.mintedCount} collected`}
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          {creators.length > 0 && (
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2">
              {creators.slice(0, 2).map((c) => (
                <button
                  key={c.handle}
                  type="button"
                  onClick={() => onOpenCreator(c.handle)}
                  className="group flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-left transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] cursor-pointer"
                  style={{ boxShadow: "var(--shadow-sm)" }}
                >
                  <CreatorAvatar handle={c.handle} displayName={c.displayName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-lg font-semibold text-[var(--fg)] group-hover:text-[var(--accent)] transition-colors">
                        {c.displayName}
                      </span>
                      <span className="font-mono text-xs text-[var(--accent)]">@{c.handle}</span>
                    </div>
                    <p className="mt-1.5 text-sm text-[var(--muted)] line-clamp-2">{c.bio}</p>
                    <div className="mt-3 flex items-center gap-4 font-mono text-xs text-[var(--muted)] tabular-nums">
                      <span>{c.postCount} articles</span>
                      <span>{c.editionCount} editions</span>
                      <span className="text-[var(--fg)] font-medium">
                        {formatGnot(c.totalTipsUgnot + c.totalSalesUgnot)} earned
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 6. FAQ */}
      <section className="border-t border-[var(--border)] pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
              Questions.
            </h2>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--border)] border-y border-[var(--border)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <span className="font-display text-xl font-medium text-[var(--fg)]">
                      {item.q}
                    </span>
                    <span className="font-mono text-sm text-[var(--muted)] shrink-0">
                      {isOpen ? "-" : "+"}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <p className="pt-3 pr-8 text-sm leading-relaxed text-[var(--muted)]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.55, ease: EASE_OUT }}
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-8 py-14 text-center sm:px-12"
        style={{ boxShadow: "var(--shadow-sm)" }}
      >
        <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
          Own your audience and your archive.
        </h2>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartWriting}
            className="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 cursor-pointer"
          >
            Claim Your @handle
          </button>
          <button
            type="button"
            onClick={onExplore}
            className="rounded-xl border border-[var(--border-strong)] px-5 py-3 text-sm font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            Explore Feed
          </button>
        </div>
      </motion.section>

      {/* Proper Multi-Column Editorial Footer (Zero Generic Icons) */}
      <footer className="border-t border-[var(--border-strong)] pt-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <svg width="22" height="22" viewBox="0 0 256 256" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  fill="currentColor"
                  d="M 60 32 L 104 54 L 104 92.4 A 68 68 0 1 1 60 156 Z M 128 128 A 28 28 0 1 0 128 184 A 28 28 0 1 0 128 128 Z"
                />
              </svg>
              <span className="font-display text-xl font-bold tracking-tight text-[var(--fg)]">
                Byline
              </span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">
              Your links, collectible writing, and direct tip jar in one permanent place.
            </p>
            <button
              type="button"
              onClick={onStartWriting}
              className="inline-block text-sm font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              Start publishing
            </button>
          </div>

          {/* Product Links */}
          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold text-[var(--fg)]">Product</div>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li>
                <button
                  type="button"
                  onClick={onExplore}
                  className="hover:text-[var(--fg)] transition-colors cursor-pointer"
                >
                  Explore Feed
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onStartWriting}
                  className="hover:text-[var(--fg)] transition-colors cursor-pointer"
                >
                  Creator Studio
                </button>
              </li>
              {posts[0] && (
                <li>
                  <button
                    type="button"
                    onClick={() => onOpenPost(posts[0].id)}
                    className="hover:text-[var(--fg)] transition-colors cursor-pointer"
                  >
                    Featured Essay
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Featured Creators */}
          <div className="md:col-span-2 space-y-3">
            <div className="text-xs font-semibold text-[var(--fg)]">Creators</div>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              {creators.slice(0, 3).map((c) => (
                <li key={c.handle}>
                  <button
                    type="button"
                    onClick={() => onOpenCreator(c.handle)}
                    className="hover:text-[var(--fg)] transition-colors cursor-pointer"
                  >
                    {c.displayName}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onStartWriting}
                  className="hover:text-[var(--fg)] transition-colors cursor-pointer"
                >
                  Claim @handle
                </button>
              </li>
            </ul>
          </div>

          {/* Ecosystem & Community */}
          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-semibold text-[var(--fg)]">Resources</div>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li>
                <a
                  href="https://adena.app"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--fg)] transition-colors"
                >
                  Adena Wallet
                </a>
              </li>
              <li>
                <a
                  href="https://faucet.gno.land"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--fg)] transition-colors"
                >
                  Testnet Faucet
                </a>
              </li>
              <li>
                <a
                  href="https://gno.land"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--fg)] transition-colors"
                >
                  Gno.land
                </a>
              </li>
              <li>
                <a
                  href="https://onyx.testnets.gno.land"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--fg)] transition-colors"
                >
                  Onyx Explorer
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal */}
        <div className="mt-14 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
          <span>© 2026 Byline. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
};
