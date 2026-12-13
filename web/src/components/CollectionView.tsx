import React, { useState } from "react";
import { Bookmark, Download, FileCode2, Flame, ShieldCheck, Trash2, X } from "lucide-react";
import { ArticleCover } from "@/components/ArticleCover";
import { EditionCardPreview } from "@/components/EditionCardPreview";
import { fetchEditionMetadataURI, formatGnot, shortAddr } from "@/lib/gno";
import { exportHighlightsMarkdown } from "@/lib/highlights";
import type { ArticlePost, CollectorEditionItem, EditionVerification, MarketSaleRecord, ReadingHighlight } from "@/types";

interface CollectionViewProps {
  items: CollectorEditionItem[];
  savedPosts: ArticlePost[];
  highlights?: ReadingHighlight[];
  saleHistory?: MarketSaleRecord[];
  ownerAddr: string;
  isDark: boolean;
  busy: boolean;
  onOpenPost: (postId: number) => void;
  onToggleBookmark: (postId: number) => void;
  onRemoveHighlight?: (id: string) => void;
  onVerifyEdition?: (tokenId: number) => Promise<EditionVerification>;
  onTransfer: (tokenId: number, recipient: string) => Promise<void>;
  onListForSale: (tokenId: number, priceGnot: string) => Promise<void>;
  onBurn: (tokenId: number) => Promise<void>;
  onExplore: () => void;
}

export const CollectionView: React.FC<CollectionViewProps> = ({
  items,
  savedPosts,
  highlights = [],
  saleHistory = [],
  ownerAddr,
  isDark,
  busy,
  onOpenPost,
  onToggleBookmark,
  onRemoveHighlight,
  onVerifyEdition,
  onTransfer,
  onListForSale,
  onBurn,
  onExplore,
}) => {
  const [tab, setTab] = useState<"editions" | "saved" | "highlights">("editions");
  const [verifyModal, setVerifyModal] = useState<{ tokenId: number; loading: boolean; data: EditionVerification | null } | null>(null);
  const [transferTokenId, setTransferTokenId] = useState<number | null>(null);
  const [listTokenId, setListTokenId] = useState<number | null>(null);
  const [listPrice, setListPrice] = useState("2");
  const [burnConfirmTokenId, setBurnConfirmTokenId] = useState<number | null>(null);
  const [recipient, setRecipient] = useState("");
  const [inspectMeta, setInspectMeta] = useState<{
    tokenId: number;
    rawUri: string;
    parsed: { name?: string; description?: string; attributes?: Array<{ trait_type?: string; value?: string | number }> } | null;
  } | null>(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const openInspectJson = async (tokenId: number) => {
    setInspectLoading(true);
    setInspectMeta({ tokenId, rawUri: "", parsed: null });
    try {
      const uri = await fetchEditionMetadataURI(tokenId);
      let parsed = null;
      const prefix = "data:application/json;base64,";
      if (uri.startsWith(prefix)) {
        const jsonStr = atob(uri.slice(prefix.length));
        parsed = JSON.parse(jsonStr);
      } else if (uri.trim().startsWith("{")) {
        parsed = JSON.parse(uri);
      }
      setInspectMeta({ tokenId, rawUri: uri, parsed });
    } catch {
      setInspectMeta({ tokenId, rawUri: "Unable to fetch TokenURIOf from chain.", parsed: null });
    } finally {
      setInspectLoading(false);
    }
  };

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
          <button
            type="button"
            onClick={() => setTab("highlights")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors cursor-pointer ${
              tab === "highlights"
                ? "bg-[var(--fg)] text-[var(--bg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            Highlights ({highlights.length})
          </button>
        </div>
      </div>

      {tab === "highlights" ? (
        highlights.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center">
            <p className="text-sm text-[var(--muted)]">
              Select text in any essay and click Save Highlight to build your quote library.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const md = exportHighlightsMarkdown(highlights);
                  const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = "byline-highlights.md";
                  a.click();
                  URL.revokeObjectURL(url);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export Markdown
              </button>
            </div>
            <div className="space-y-3">
              {highlights.map((h) => (
                <div
                  key={h.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenPost(h.postId)}
                      className="text-xs font-semibold text-[var(--fg)] hover:text-[var(--accent)] cursor-pointer"
                    >
                      {h.postTitle} (@{h.authorHandle})
                    </button>
                    {onRemoveHighlight && (
                      <button
                        type="button"
                        onClick={() => onRemoveHighlight(h.id)}
                        className="rounded-lg p-1 text-[var(--muted)] hover:text-red-500 cursor-pointer"
                        aria-label="Remove highlight"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <blockquote className="mt-2 text-sm leading-relaxed text-[var(--fg-body)]">
                    &ldquo;{h.quote}&rdquo;
                  </blockquote>
                </div>
              ))}
            </div>
          </div>
        )
      ) : tab === "saved" ? (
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
                  ) : listTokenId === item.edition.tokenId ? (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await onListForSale(item.edition.tokenId, listPrice);
                        setListTokenId(null);
                      }}
                      className="flex flex-col gap-2 border-t border-[var(--border)] pt-2"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          placeholder="Price in GNOT"
                          value={listPrice}
                          onChange={(e) => setListPrice(e.target.value)}
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <span className="shrink-0 font-mono text-xs text-[var(--muted)]">GNOT</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={busy}
                          className="flex-1 rounded-xl bg-[var(--accent)] py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                        >
                          Approve & List
                        </button>
                        <button
                          type="button"
                          onClick={() => setListTokenId(null)}
                          className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : burnConfirmTokenId === item.edition.tokenId ? (
                    <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-2">
                      <p className="text-xs text-red-500">
                        Permanently burn Token #{item.edition.tokenId} and reclaim on-chain storage deposit?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            await onBurn(item.edition.tokenId);
                            setBurnConfirmTokenId(null);
                          }}
                          className="flex-1 rounded-xl bg-red-600 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                        >
                          Confirm Burn
                        </button>
                        <button
                          type="button"
                          onClick={() => setBurnConfirmTokenId(null)}
                          className="rounded-xl border border-[var(--border-strong)] px-3.5 py-2 text-xs text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                      <span className="font-mono text-xs text-[var(--muted)]">
                        Edition #{item.edition.serial} · Token #{item.edition.tokenId}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {onVerifyEdition && (
                          <button
                            type="button"
                            onClick={async () => {
                              setVerifyModal({ tokenId: item.edition.tokenId, loading: true, data: null });
                              try {
                                const data = await onVerifyEdition(item.edition.tokenId);
                                setVerifyModal({ tokenId: item.edition.tokenId, loading: false, data });
                              } catch {
                                setVerifyModal({ tokenId: item.edition.tokenId, loading: false, data: { valid: false, error: "Verification query failed" } });
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                          >
                            <ShieldCheck className="h-3 w-3" />
                            Verify Proof
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openInspectJson(item.edition.tokenId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                        >
                          <FileCode2 className="h-3 w-3" />
                          Inspect JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => setListTokenId(item.edition.tokenId)}
                          className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                        >
                          List
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferTokenId(item.edition.tokenId)}
                          className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors cursor-pointer"
                        >
                          Send / Gift
                        </button>
                        <button
                          type="button"
                          onClick={() => setBurnConfirmTokenId(item.edition.tokenId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Flame className="h-3 w-3" />
                          Burn
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {inspectMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="font-display text-lg font-semibold text-[var(--fg)]">
                GRC721 On-Chain Metadata (Token #{inspectMeta.tokenId})
              </h3>
              <button
                type="button"
                onClick={() => setInspectMeta(null)}
                aria-label="Close metadata modal"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {inspectLoading ? (
              <p className="py-6 text-sm text-[var(--muted)]">Querying TokenURIOf("{inspectMeta.tokenId}")...</p>
            ) : inspectMeta.parsed ? (
              <div className="mt-4 space-y-3 text-xs">
                <div>
                  <div className="text-[var(--muted)]">Name</div>
                  <div className="font-semibold text-[var(--fg)]">{inspectMeta.parsed.name}</div>
                </div>
                {inspectMeta.parsed.description && (
                  <div>
                    <div className="text-[var(--muted)]">Description</div>
                    <div className="text-[var(--fg)]">{inspectMeta.parsed.description}</div>
                  </div>
                )}
                {Array.isArray(inspectMeta.parsed.attributes) && (
                  <div>
                    <div className="mb-1.5 text-[var(--muted)]">Attributes</div>
                    <div className="grid grid-cols-2 gap-2">
                      {inspectMeta.parsed.attributes.map((attr, idx) => (
                        <div key={idx} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5">
                          <div className="text-[10px] text-[var(--muted)]">{attr.trait_type}</div>
                          <div className="font-mono font-medium text-[var(--fg)]">{String(attr.value)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <pre className="max-h-36 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-[10.5px] text-[var(--muted)]">
                  {JSON.stringify(inspectMeta.parsed, null, 2)}
                </pre>
              </div>
            ) : (
              <p className="py-4 font-mono text-xs text-[var(--muted)] break-all">{inspectMeta.rawUri}</p>
            )}
          </div>
        </div>
      )}

      {verifyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setVerifyModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edition Provenance"
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[var(--fg)]">
                <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
                Edition Provenance (Token #{verifyModal.tokenId})
              </h3>
              <button
                type="button"
                onClick={() => setVerifyModal(null)}
                aria-label="Close provenance modal"
                className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {verifyModal.loading ? (
              <p className="py-6 text-center text-xs text-[var(--muted)]">Verifying on-chain SHA-256...</p>
            ) : verifyModal.data ? (
              <div className="mt-4 space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5">
                  <span className="font-semibold text-[var(--fg)]">SHA-256 Chain Proof</span>
                  <span className={`font-mono font-semibold ${verifyModal.data.valid ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>
                    {verifyModal.data.valid ? "VALID" : "INVALID"}
                  </span>
                </div>
                <div className="space-y-1.5 font-mono text-[11px] text-[var(--muted)]">
                  <div>Minted Version: v{verifyModal.data.mintedVersion || 1} (Latest: v{verifyModal.data.latestVersion || 1})</div>
                  {verifyModal.data.minter && <div>Original Minter: {shortAddr(verifyModal.data.minter)}</div>}
                  {verifyModal.data.mintedHash && <div className="break-all">Minted Hash: {verifyModal.data.mintedHash}</div>}
                  {verifyModal.data.chainHash && <div className="break-all">Chain Hash: {verifyModal.data.chainHash}</div>}
                </div>
                {saleHistory.filter((s) => s.tokenId === verifyModal.tokenId).length > 0 && (
                  <div className="border-t border-[var(--border)] pt-3">
                    <div className="font-semibold text-[var(--fg)]">Secondary Trade History</div>
                    <div className="mt-2 space-y-1.5 font-mono text-[11px]">
                      {saleHistory
                        .filter((s) => s.tokenId === verifyModal.tokenId)
                        .map((s) => (
                          <div key={s.id} className="flex items-center justify-between">
                            <span>{shortAddr(s.seller)} to {shortAddr(s.buyer)} ({s.kind})</span>
                            <span className="text-[var(--fg)]">{formatGnot(s.priceUgnot)}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
