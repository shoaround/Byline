import React from "react";
import { motion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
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
  onCollect,
  busy,
  isDark,
}) => {
  if (!open) return null;

  const pct =
    post.maxSupply > 0
      ? Math.min(100, Math.round((post.mintedCount / post.maxSupply) * 100))
      : 0;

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
              {post.priceUgnot > 0 && <GnotIcon size={18} />}
              {post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free Collect"}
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

          {post.coAuthor && post.coAuthorBps > 0 && (
            <div className="rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5 font-mono text-xs text-[var(--muted)]">
              Automatic split: {post.coAuthorBps / 100}% to co-author{" "}
              <span className="text-[var(--fg)]">{shortAddr(post.coAuthor)}</span>
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onCollect}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Collect Edition #{post.mintedCount + 1}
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
