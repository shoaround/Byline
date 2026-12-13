import React from "react";
import { ShoppingBag, Tag, XCircle } from "lucide-react";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { MarketListing, MarketStats } from "@/types";

interface MarketViewProps {
  listings: MarketListing[];
  stats: MarketStats | null;
  viewerAddr: string;
  isDark: boolean;
  busy: boolean;
  onOpenPost: (postId: number) => void;
  onBuyListing: (listing: MarketListing) => Promise<void>;
  onCancelListing: (tokenId: number) => Promise<void>;
  onGoCollection: () => void;
  onExplore: () => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  listings,
  stats,
  viewerAddr,
  isDark,
  busy,
  onOpenPost,
  onBuyListing,
  onCancelListing,
  onGoCollection,
  onExplore,
}) => {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
            Secondary Edition Market
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Trade GRC721 editions with 10% perpetual royalty streamed to the original author and 2-hop citations.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoCollection}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-4 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
        >
          <Tag className="h-3.5 w-3.5" />
          List From Collection
        </button>
      </div>

      {stats && (
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4 border-b border-[var(--border)] pb-6">
          <div>
            <div className="text-xs text-[var(--muted)]">Active Listings</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--fg)] tabular-nums">
              {stats.activeListings}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">Completed Sales</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--fg)] tabular-nums">
              {stats.totalSales}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">Secondary Volume</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--fg)] tabular-nums">
              {formatGnot(stats.totalVolumeUgnot)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[var(--muted)]">Perpetual Royalties</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[var(--accent)] tabular-nums">
              {formatGnot(stats.totalRoyaltiesUgnot)}
            </div>
          </div>
        </div>
      )}

      {listings.length === 0 ? (
        <div
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center"
          style={{ boxShadow: "var(--shadow-sm)" }}
        >
          <p className="text-sm text-[var(--muted)]">
            No editions are currently listed on the secondary market.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={onGoCollection}
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
            >
              List an Edition
            </button>
            <button
              type="button"
              onClick={onExplore}
              className="rounded-xl border border-[var(--border-strong)] px-5 py-2.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              Explore Primary Editions
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {listings.map((item) => {
            const isSeller = Boolean(viewerAddr && viewerAddr === item.seller);
            const royaltyPct = (item.royaltyBps / 100).toFixed(0);
            const sellerPct = (100 - item.royaltyBps / 100).toFixed(0);
            return (
              <div
                key={item.tokenId}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                style={{ boxShadow: "var(--shadow-sm)" }}
              >
                <div className="overflow-hidden rounded-xl border border-[var(--border)]">
                  <EditionCardPreview
                    tokenId={item.tokenId}
                    title={item.postTitle}
                    authorHandle={item.authorHandle}
                    slug={`post-${item.postId}`}
                    serial={item.serial}
                    maxSupply={0}
                    priceUgnot={item.priceUgnot}
                    collectorAddr={item.seller}
                    blockHeight={item.listedHeight}
                    dark={isDark}
                  />
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenPost(item.postId)}
                        className="text-left font-display text-lg font-semibold text-[var(--fg)] hover:text-[var(--accent)] transition-colors cursor-pointer truncate block max-w-full"
                      >
                        {item.postTitle}
                      </button>
                      <div className="mt-0.5 font-mono text-xs text-[var(--muted)]">
                        Token #{item.tokenId} · Edition #{item.serial} · Seller {shortAddr(item.seller)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
                        {formatGnot(item.priceUgnot)}
                      </div>
                      <div className="font-mono text-[10.5px] text-[var(--muted)]">
                        {sellerPct}% seller · {royaltyPct}% royalty
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[var(--border)] pt-3">
                    {isSeller ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancelListing(item.tokenId)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-500/30 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Listing
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onBuyListing(item)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Buy Edition for {formatGnot(item.priceUgnot)}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
