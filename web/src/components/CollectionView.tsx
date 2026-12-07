import React, { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, CollectorEditionItem } from "@/types";

interface CollectionViewProps {
  items: CollectorEditionItem[];
  savedPosts: ArticlePost[];
  ownerAddr: string;
  isDark: boolean;
  busy: boolean;
  onOpenPost: (postId: number) => void;
  onToggleBookmark: (postId: number) => void;
  onTransfer: (tokenId: number, recipient: string) => Promise<void>;
  onExplore: () => void;
}

export const CollectionView: React.FC<CollectionViewProps> = ({
  items,
  savedPosts,
  ownerAddr,
  isDark,
  busy,
  onOpenPost,
  onToggleBookmark,
  onTransfer,
  onExplore,
}) => {
  const [tab, setTab] = useState<"editions" | "saved">("editions");
  const [transferTokenId, setTransferTokenId] = useState<number | null>(null);
  const [recipient, setRecipient] = useState("");

  const handleSubmit = async (e: React.FormEvent, tokenId: number) => {
    e.preventDefault();
    if (!recipient.trim()) return;
    await onTransfer(tokenId, recipient.trim());
    setRecipient("");
    setTransferTokenId(null);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
            My Collection
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Editions you have collected. Keep them or send them to another wallet.
          </p>
        </div>
        <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("editions")}
            className={`rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
              tab === "editions"
                ? "bg-[var(--fg)] text-[var(--bg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            Editions ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
              tab === "saved"
                ? "bg-[var(--fg)] text-[var(--bg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            <Bookmark className="h-3 w-3" />
            Reading List ({savedPosts.length})
          </button>
        </div>
      </div>

      {tab === "saved" ? (
        savedPosts.length === 0 ? (
          <div
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center"
            style={{ boxShadow: "var(--shadow-sm)" }}
          >
            <p className="text-sm text-[var(--muted)]">
              No saved articles yet. Bookmark any story while reading to keep it here.
            </p>
            <button
              type="button"
              onClick={onExplore}
              className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
            >
              Explore Stories
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {savedPosts.map((post) => (
              <article
                key={post.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                style={{ boxShadow: "var(--shadow-sm)" }}
              >
                <button
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="aspect-[16/9] w-full overflow-hidden bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <ArticleCover slug={post.slug} title={post.title} />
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
                    <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">{post.summary}</p>
                  </button>
                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)]">
                    <span className="font-mono">@{post.authorHandle}</span>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(post.id)}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[var(--muted)] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : items.length === 0 ? (
        <div
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          <p className="text-sm text-[var(--muted)]">You have not collected any editions yet.</p>
          <button
            type="button"
            onClick={onExplore}
            className="mt-5 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
          >
            Explore Editions
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {items.filter((item) => item && item.edition).map((item) => {
            const isTransferring = transferTokenId === item.edition.tokenId;
            return (
              <div
                key={item.edition.tokenId}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                style={{ boxShadow: "var(--shadow-sm)" }}
              >
                <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                  <EditionCardPreview
                    tokenId={item.edition.tokenId}
                    title={item.postTitle}
                    authorHandle={item.authorHandle}
                    slug={item.slug}
                    serial={item.edition.serial}
                    maxSupply={item.maxSupply}
                    priceUgnot={item.edition.paidUgnot}
                    collectorAddr={ownerAddr}
                    blockHeight={item.edition.mintedHeight}
                    dark={isDark}
                  />
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenPost(item.edition.postId)}
                      className="text-left font-display text-lg font-semibold text-[var(--fg)] hover:text-[var(--accent)] transition-colors cursor-pointer truncate"
                    >
                      {item.postTitle}
                    </button>
                    <span className="shrink-0 font-mono text-xs text-[var(--muted)] tabular-nums">
                      {item.edition.paidUgnot > 0 ? formatGnot(item.edition.paidUgnot) : "Free"}
                    </span>
                  </div>

                  {isTransferring ? (
                    <form
                      onSubmit={(e) => handleSubmit(e, item.edition.tokenId)}
                      className="flex flex-col gap-2 pt-2 border-t border-[var(--border)]"
                    >
                      <input
                        type="text"
                        placeholder="Recipient address (g1...)"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={busy}
                          className="flex-1 rounded-xl bg-[var(--accent)] py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                        >
                          Confirm Send
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTransferTokenId(null);
                            setRecipient("");
                          }}
                          className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
                      <span className="font-mono text-xs text-[var(--muted)]">
                        Edition #{item.edition.serial} · Token #{item.edition.tokenId}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTransferTokenId(item.edition.tokenId)}
                        className="rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                      >
                        Send / Gift
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
