import React from "react";
import { motion } from "framer-motion";
import { Gift, Minus, Plus, Sparkles, X } from "lucide-react";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { GnotIcon } from "@/components/GnotIcon";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { ArticlePost, EditionReceipt } from "@/types";

interface CollectModalProps {
  open: boolean;
  onClose: () => void;
  post: ArticlePost;
  editions: EditionReceipt[];
  collectorAddr: string;
  walletMintedCount: number;
  quantity: number;
  setQuantity: (q: number) => void;
  giftRecipient: string;
  setGiftRecipient: (v: string) => void;
  referrerInput: string;
  setReferrerInput: (v: string) => void;
  onCollect: () => void;
  busy: boolean;
  isDark: boolean;
}

export const CollectModal: React.FC<CollectModalProps> = ({
  open,
  onClose,
  post,
  editions,
  collectorAddr,
  walletMintedCount,
  quantity,
  setQuantity,
  giftRecipient,
  setGiftRecipient,
  onCollect,
  busy,
  isDark,
}) => {
  if (!open) return null;

  const pct =
    post.maxSupply > 0
      ? Math.min(100, Math.round((post.mintedCount / post.maxSupply) * 100))
      : 0;

  const nowSec = Math.floor(Date.now() / 1000);
  const windowExpired = Boolean(post.collectUntilUnix && post.collectUntilUnix > 0 && nowSec > post.collectUntilUnix);
  const isClosed = Boolean(post.collectClosed);
  const soldOut = post.maxSupply > 0 && post.mintedCount >= post.maxSupply;
  const maxPerWallet = post.maxPerWallet || 0;
  const walletLimitReached = maxPerWallet > 0 && walletMintedCount >= maxPerWallet;

  const remainingSupply = post.maxSupply > 0 ? Math.max(0, post.maxSupply - post.mintedCount) : 10;
  const remainingWallet = maxPerWallet > 0 ? Math.max(0, maxPerWallet - walletMintedCount) : 10;
  const maxQty = Math.max(1, Math.min(10, remainingSupply, remainingWallet));
  const safeQty = Math.min(Math.max(1, quantity), maxQty);
  const totalCost = post.priceUgnot * safeQty;
  const blocked = isClosed || windowExpired || soldOut || walletLimitReached;

  let buttonLabel = `Collect Edition #${post.mintedCount + 1}`;
  if (isClosed) {
    buttonLabel = "Collecting Closed";
  } else if (windowExpired) {
    buttonLabel = "Collect Window Ended";
  } else if (soldOut) {
    buttonLabel = "Sold Out";
  } else if (walletLimitReached) {
    buttonLabel = `Wallet Limit Reached (${walletMintedCount}/${maxPerWallet})`;
  } else if (giftRecipient.trim() && safeQty > 1) {
    buttonLabel = `Gift ${safeQty} Editions to ${giftRecipient.trim()}`;
  } else if (giftRecipient.trim()) {
    buttonLabel = `Gift Edition #${post.mintedCount + 1} to ${giftRecipient.trim()}`;
  } else if (safeQty > 1) {
    buttonLabel = `Collect ${safeQty} Editions`;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Collect Edition"
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">
              Collect Edition
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collect modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--border)]">
          <EditionCardPreview
            tokenId={post.mintedCount + 1}
            title={post.title}
            authorHandle={post.authorHandle}
            slug={post.slug}
            serial={post.mintedCount + 1}
            maxSupply={post.maxSupply}
            priceUgnot={post.priceUgnot}
            collectorAddr={collectorAddr}
            blockHeight={post.createdHeight}
            dark={isDark}
          />
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex items-baseline justify-between">
            <span className="inline-flex items-center gap-2 font-mono text-xl font-semibold text-[var(--fg)] tabular-nums">
              {totalCost > 0 && <GnotIcon size={18} />}
              {totalCost > 0 ? formatGnot(totalCost) : "Free Collect"}
            </span>
            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              {post.maxSupply > 0
                ? `${post.mintedCount} of ${post.maxSupply} minted`
                : `${post.mintedCount} minted (Open)`}
            </span>
          </div>

          {post.maxSupply > 0 && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}

          {(maxPerWallet > 0 || (post.collectUntilUnix && post.collectUntilUnix > 0) || isClosed) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--muted)]">
              <span>
                {maxPerWallet > 0
                  ? `Limit: ${maxPerWallet}/wallet · Yours: ${walletMintedCount}/${maxPerWallet}`
                  : "Unlimited per wallet"}
              </span>
              {isClosed ? (
                <span className="text-[var(--error)]">Closed by author</span>
              ) : post.collectUntilUnix && post.collectUntilUnix > 0 ? (
                <span className={windowExpired ? "text-[var(--error)]" : ""}>
                  {windowExpired
                    ? "Window ended"
                    : `Ends ${new Date(post.collectUntilUnix * 1000).toLocaleDateString()}`}
                </span>
              ) : null}
            </div>
          )}

          {!blocked && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1">
                  Quantity (max {maxQty})
                </label>
                <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2 py-1.5">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={safeQty <= 1}
                    onClick={() => setQuantity(Math.max(1, safeQty - 1))}
                    className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
                    {safeQty}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={safeQty >= maxQty}
                    onClick={() => setQuantity(Math.min(maxQty, safeQty + 1))}
                    className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-[var(--muted)] mb-1">
                  <Gift className="h-3 w-3" />
                  Gift to @handle / g1... (optional)
                </label>
                <input
                  type="text"
                  value={giftRecipient}
                  onChange={(e) => setGiftRecipient(e.target.value)}
                  placeholder="@handle or g1..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>
          )}

          {post.coAuthor && post.coAuthorBps > 0 && (
            <div className="rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--muted)]">
              Automatic split: {post.coAuthorBps / 100}% to co-author{" "}
              <span className="text-[var(--fg)]">{shortAddr(post.coAuthor)}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy || blocked}
            onClick={onCollect}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {buttonLabel}
          </button>

          {editions.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)]">
              <div className="text-xs font-medium text-[var(--muted)] mb-2">
                Recent collectors ({editions.length})
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {editions.slice(0, 6).map((ed) => (
                  <div
                    key={ed.tokenId}
                    className="flex items-center justify-between text-xs font-mono"
                  >
                    <span className="text-[var(--fg)]">
                      #{ed.serial} {shortAddr(ed.collector)}
                    </span>
                    <span className="text-[var(--muted)] tabular-nums">
                      {ed.paidUgnot > 0 ? formatGnot(ed.paidUgnot) : "Free"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
