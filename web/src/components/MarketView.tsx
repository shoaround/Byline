import React, { useState } from "react";
import { Check, Coins, Pencil, ShoppingBag, Tag, XCircle } from "lucide-react";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { formatGnot, shortAddr } from "@/lib/gno";
import type { ArticlePost, CollectorEditionItem, MarketListing, MarketOffer, MarketSaleRecord, MarketStats, PostOffer } from "@/types";

interface MarketViewProps {
  listings: MarketListing[];
  offers?: MarketOffer[];
  postOffers?: PostOffer[];
  saleHistory?: MarketSaleRecord[];
  posts?: ArticlePost[];
  ownedEditions?: CollectorEditionItem[];
  ownedTokenIds?: number[];
  stats: MarketStats | null;
  viewerAddr: string;
  isDark: boolean;
  busy: boolean;
  onOpenPost: (postId: number) => void;
  onBuyListing: (listing: MarketListing) => Promise<void>;
  onCancelListing: (tokenId: number) => Promise<void>;
  onUpdateListingPrice?: (tokenId: number, newPriceUgnot: number) => Promise<void>;
  onMakeOffer?: (tokenId: number, priceUgnot: number) => Promise<void>;
  onCancelOffer?: (offerId: number) => Promise<void>;
  onAcceptOffer?: (offerId: number, tokenId: number) => Promise<void>;
  onMakePostOffer?: (postId: number, priceUgnot: number) => Promise<void>;
  onCancelPostOffer?: (offerId: number) => Promise<void>;
  onAcceptPostOffer?: (offerId: number, tokenId: number) => Promise<void>;
  onGoCollection: () => void;
  onExplore: () => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  listings,
  offers = [],
  postOffers = [],
  saleHistory = [],
  posts = [],
  ownedEditions = [],
  ownedTokenIds = [],
  stats,
  viewerAddr,
  isDark,
  busy,
  onOpenPost,
  onBuyListing,
  onCancelListing,
  onUpdateListingPrice,
  onMakeOffer,
  onCancelOffer,
  onAcceptOffer,
  onMakePostOffer,
  onCancelPostOffer,
  onAcceptPostOffer,
  onGoCollection,
  onExplore,
}) => {
  const [repriceTokenId, setRepriceTokenId] = useState<number | null>(null);
  const [repriceGnot, setRepriceGnot] = useState("");
  const [offerTokenId, setOfferTokenId] = useState<number | null>(null);
  const [offerGnot, setOfferGnot] = useState("");
  const [customTokenId, setCustomTokenId] = useState("");
  const [customOfferGnot, setCustomOfferGnot] = useState("");
  const [floorPostId, setFloorPostId] = useState<string>("");
  const [floorBidGnot, setFloorBidGnot] = useState("");
  const [acceptTokenByOffer, setAcceptTokenByOffer] = useState<Record<number, number>>({});
  const ownedSet = new Set(ownedTokenIds);

  const floorByPost = Array.from(
    listings.reduce((acc, l) => {
      const prev = acc.get(l.postId);
      if (!prev || l.priceUgnot < prev.priceUgnot) acc.set(l.postId, l);
      return acc;
    }, new Map<number, MarketListing>()).values()
  );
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

                  <div className="space-y-2 border-t border-[var(--border)] pt-3">
                    {isSeller ? (
                      <>
                        <div className="flex gap-2">
                          {onUpdateListingPrice && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRepriceTokenId(repriceTokenId === item.tokenId ? null : item.tokenId);
                                setRepriceGnot((item.priceUgnot / 1_000_000).toString());
                              }}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-50 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Reprice
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onCancelListing(item.tokenId)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-500/30 py-2.5 text-xs font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel Listing
                          </button>
                        </div>
                        {repriceTokenId === item.tokenId && onUpdateListingPrice && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const ugnot = Math.round(parseFloat(repriceGnot) * 1_000_000);
                              if (!Number.isFinite(ugnot) || ugnot <= 0) return;
                              await onUpdateListingPrice(item.tokenId, ugnot);
                              setRepriceTokenId(null);
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={repriceGnot}
                              onChange={(e) => setRepriceGnot(e.target.value)}
                              placeholder="New price (GNOT)"
                              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="rounded-lg bg-[var(--fg)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] disabled:opacity-50 cursor-pointer"
                            >
                              Save
                            </button>
                          </form>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onBuyListing(item)}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            Buy for {formatGnot(item.priceUgnot)}
                          </button>
                          {onMakeOffer && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setOfferTokenId(offerTokenId === item.tokenId ? null : item.tokenId);
                                setOfferGnot("");
                              }}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] disabled:opacity-50 cursor-pointer"
                            >
                              <Coins className="h-3.5 w-3.5" />
                              Offer
                            </button>
                          )}
                        </div>
                        {offerTokenId === item.tokenId && onMakeOffer && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const ugnot = Math.round(parseFloat(offerGnot) * 1_000_000);
                              if (!Number.isFinite(ugnot) || ugnot <= 0) return;
                              await onMakeOffer(item.tokenId, ugnot);
                              setOfferTokenId(null);
                              setOfferGnot("");
                            }}
                            className="flex gap-2"
                          >
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={offerGnot}
                              onChange={(e) => setOfferGnot(e.target.value)}
                              placeholder="Offer amount (GNOT)"
                              className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                            />
                            <button
                              type="submit"
                              disabled={busy}
                              className="rounded-lg bg-[var(--fg)] px-3 py-1.5 text-xs font-medium text-[var(--bg)] disabled:opacity-50 cursor-pointer"
                            >
                              Place Bid
                            </button>
                          </form>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

        {floorByPost.length > 0 && (
        <div className="mb-8">
          <div className="mb-2.5 text-xs font-semibold text-[var(--fg)]">Floor Prices by Article</div>
          <div className="flex flex-wrap gap-2">
            {floorByPost.map((fl) => (
              <button
                key={fl.postId}
                type="button"
                onClick={() => onOpenPost(fl.postId)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs hover:border-[var(--accent)] cursor-pointer"
              >
                <span className="truncate max-w-[180px] text-[var(--fg)]">{fl.postTitle}</span>
                <span className="font-mono font-semibold text-[var(--accent)]">{formatGnot(fl.priceUgnot)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Escrowed Edition Offers */}
      <section className="mt-10 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
              Active Offers ({offers.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Escrowed GNOT bids on any edition. Accepting settles 90% to owner and 10% perpetual royalty.
            </p>
          </div>
          {onMakeOffer && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const tid = parseInt(customTokenId, 10);
                const ugnot = Math.round(parseFloat(customOfferGnot) * 1_000_000);
                if (!Number.isFinite(tid) || tid <= 0 || !Number.isFinite(ugnot) || ugnot <= 0) {
                  return;
                }
                await onMakeOffer(tid, ugnot);
                setCustomTokenId("");
                setCustomOfferGnot("");
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <input
                type="number"
                min="1"
                required
                value={customTokenId}
                onChange={(e) => setCustomTokenId(e.target.value)}
                placeholder="Edition #ID"
                className="w-28 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={customOfferGnot}
                onChange={(e) => setCustomOfferGnot(e.target.value)}
                placeholder="Bid (GNOT)"
                className="w-28 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[var(--fg)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg)] disabled:opacity-50 cursor-pointer"
              >
                Make Offer
              </button>
            </form>
          )}
        </div>

        {offers.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--muted)]">
            No active offers yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {offers.map((o) => {
              const isBidder = Boolean(viewerAddr && viewerAddr === o.bidder);
              const isOwner = ownedSet.has(o.tokenId);
              return (
                <div
                  key={o.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenPost(o.postId)}
                      className="font-medium text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {o.postTitle}
                    </button>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                      Token #{o.tokenId} · Edition #{o.serial} · Bidder {shortAddr(o.bidder)} · Block #{o.createdHeight}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
                      {formatGnot(o.priceUgnot)}
                    </span>
                    {isBidder && onCancelOffer && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancelOffer(o.id)}
                        className="rounded-lg border border-red-500/30 px-2.5 py-1 font-medium text-red-500 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                      >
                        Cancel Offer
                      </button>
                    )}
                    {isOwner && onAcceptOffer && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onAcceptOffer(o.id, o.tokenId)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      >
                        <Check className="h-3 w-3" />
                        Accept Offer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Article-Wide Floor Offers */}
      <section className="mt-10 border-t border-[var(--border)] pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
              Article-Wide Floor Offers ({postOffers.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Bid on any edition of an essay. Any holder can accept with 90/10 perpetual royalty.
            </p>
          </div>
          {onMakePostOffer && posts.length > 0 && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const pid = parseInt(floorPostId || String(posts[0]?.id || ""), 10);
                const ugnot = Math.round(parseFloat(floorBidGnot) * 1_000_000);
                if (!Number.isFinite(pid) || pid <= 0 || !Number.isFinite(ugnot) || ugnot <= 0) return;
                await onMakePostOffer(pid, ugnot);
                setFloorBidGnot("");
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <select
                aria-label="Select article for floor offer"
                value={floorPostId || String(posts[0]?.id || "")}
                onChange={(e) => setFloorPostId(e.target.value)}
                className="max-w-[200px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              >
                {posts.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} {p.title}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={floorBidGnot}
                onChange={(e) => setFloorBidGnot(e.target.value)}
                placeholder="Floor Bid (GNOT)"
                className="w-32 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-[var(--fg)] px-3.5 py-1.5 text-xs font-medium text-[var(--bg)] disabled:opacity-50 cursor-pointer"
              >
                Place Floor Bid
              </button>
            </form>
          )}
        </div>

        {postOffers.length === 0 ? (
          <p className="mt-4 text-xs text-[var(--muted)]">No active article-wide floor offers yet.</p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            {postOffers.map((po) => {
              const isBidder = Boolean(viewerAddr && viewerAddr === po.bidder);
              const eligible = ownedEditions.filter((ed) => ed.edition.postId === po.postId);
              const selectedTid = acceptTokenByOffer[po.id] || eligible[0]?.edition.tokenId || 0;
              return (
                <div
                  key={po.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onOpenPost(po.postId)}
                      className="font-medium text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {po.postTitle}
                    </button>
                    <div className="mt-0.5 font-mono text-[11px] text-[var(--muted)]">
                      Any Edition of #{po.postId} · Bidder {shortAddr(po.bidder)} · Block #{po.createdHeight}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-semibold text-[var(--fg)] tabular-nums">
                      {formatGnot(po.priceUgnot)}
                    </span>
                    {isBidder && onCancelPostOffer && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancelPostOffer(po.id)}
                        className="rounded-lg border border-red-500/30 px-2.5 py-1 font-medium text-red-500 hover:bg-red-500/10 disabled:opacity-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                    {!isBidder && eligible.length > 0 && onAcceptPostOffer && (
                      <div className="flex items-center gap-1.5">
                        {eligible.length > 1 && (
                          <select
                            value={selectedTid}
                            onChange={(e) =>
                              setAcceptTokenByOffer((prev) => ({
                                ...prev,
                                [po.id]: Number(e.target.value),
                              }))
                            }
                            className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 font-mono text-[11px] text-[var(--fg)]"
                          >
                            {eligible.map((ed) => (
                              <option key={ed.edition.tokenId} value={ed.edition.tokenId}>
                                Token #{ed.edition.tokenId}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          disabled={busy || !selectedTid}
                          onClick={() => onAcceptPostOffer(po.id, selectedTid)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="h-3 w-3" />
                          Accept (#{selectedTid})
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Secondary Sales History */}
      <section className="mt-10 border-t border-[var(--border)] pt-8">
        <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
          Recent Secondary Sales ({saleHistory.length})
        </h2>
        {saleHistory.length === 0 ? (
          <p className="mt-3 text-xs text-[var(--muted)]">No completed secondary trades recorded yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Article</th>
                  <th className="px-4 py-2.5 font-medium">Token</th>
                  <th className="px-4 py-2.5 font-medium">Price</th>
                  <th className="px-4 py-2.5 font-medium">10% Royalty</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Block</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] font-mono">
                {saleHistory.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-2.5 font-sans font-medium text-[var(--fg)]">{s.postTitle}</td>
                    <td className="px-4 py-2.5 text-[var(--muted)]">#{s.tokenId}</td>
                    <td className="px-4 py-2.5 text-[var(--fg)]">{formatGnot(s.priceUgnot)}</td>
                    <td className="px-4 py-2.5 text-[var(--accent)]">{formatGnot(s.royaltyUgnot)}</td>
                    <td className="px-4 py-2.5 text-[var(--muted)]">{s.kind}</td>
                    <td className="px-4 py-2.5 text-[var(--muted)]">#{s.height}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
