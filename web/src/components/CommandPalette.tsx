import React, { useEffect, useMemo, useState } from "react";
import { BookOpen, Coins, FileText, PenLine, Search, Sparkles, Sun, Tag, User, X } from "lucide-react";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost, ArticleSeries, BountyItem, CreatorProfile, MarketListing } from "@/types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  posts: ArticlePost[];
  creators: CreatorProfile[];
  series: ArticleSeries[];
  listings: MarketListing[];
  bounties: BountyItem[];
  onOpenPost: (postId: number) => void;
  onOpenCreator: (handle: string) => void;
  onNavigate: (dest: "explore" | "market" | "bounties" | "press" | "collection" | "studio" | "docs") => void;
  onToggleTheme: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  posts,
  creators,
  series,
  listings,
  bounties,
  onOpenPost,
  onOpenCreator,
  onNavigate,
  onToggleTheme,
}) => {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    const items: Array<{
      id: string;
      group: string;
      title: string;
      subtitle: string;
      icon: React.ReactNode;
      action: () => void;
    }> = [];

    const match = (s: string) => !q || s.toLowerCase().includes(q);

    posts
      .filter((p) => match(`${p.title} ${p.authorHandle} ${p.tags.join(" ")}`))
      .slice(0, 6)
      .forEach((p) => {
        items.push({
          id: `post-${p.id}`,
          group: "Articles",
          title: p.title,
          subtitle: `@${p.authorHandle} · ${p.priceUgnot > 0 ? formatGnot(p.priceUgnot) : "Free"}`,
          icon: <FileText className="h-3.5 w-3.5 text-[var(--muted)]" />,
          action: () => {
            onClose();
            onOpenPost(p.id);
          },
        });
      });

    creators
      .filter((c) => match(`${c.displayName} ${c.handle} ${c.bio}`))
      .slice(0, 5)
      .forEach((c) => {
        items.push({
          id: `creator-${c.handle}`,
          group: "Creators",
          title: c.displayName,
          subtitle: `@${c.handle} · ${c.postCount} articles`,
          icon: <User className="h-3.5 w-3.5 text-[var(--muted)]" />,
          action: () => {
            onClose();
            onOpenCreator(c.handle);
          },
        });
      });

    series
      .filter((s) => match(`${s.title} ${s.slug} ${s.authorHandle}`))
      .slice(0, 4)
      .forEach((s) => {
        const firstId = s.postIds[0];
        if (!firstId) return;
        items.push({
          id: `series-${s.slug}`,
          group: "Series",
          title: s.title,
          subtitle: `${s.postIds.length} parts · @${s.authorHandle}`,
          icon: <BookOpen className="h-3.5 w-3.5 text-[var(--muted)]" />,
          action: () => {
            onClose();
            onOpenPost(firstId);
          },
        });
      });

    listings
      .filter((l) => match(`${l.postTitle} ${l.authorHandle} #${l.tokenId}`))
      .slice(0, 3)
      .forEach((l) => {
        items.push({
          id: `listing-${l.tokenId}`,
          group: "Market",
          title: `${l.postTitle} (#${l.tokenId})`,
          subtitle: formatGnot(l.priceUgnot),
          icon: <Tag className="h-3.5 w-3.5 text-[var(--muted)]" />,
          action: () => {
            onClose();
            onNavigate("market");
          },
        });
      });

    bounties
      .filter((b) => match(`${b.title} ${b.tagsCsv}`))
      .slice(0, 3)
      .forEach((b) => {
        items.push({
          id: `bounty-${b.id}`,
          group: "Bounties",
          title: b.title,
          subtitle: `${formatGnot(b.rewardUgnot)} · ${b.status}`,
          icon: <Coins className="h-3.5 w-3.5 text-[var(--muted)]" />,
          action: () => {
            onClose();
            onNavigate("bounties");
          },
        });
      });

    const quick = [
      { id: "q-write", title: "Write New Essay", subtitle: "Open Markdown Studio", icon: <PenLine className="h-3.5 w-3.5" />, action: () => { onClose(); onNavigate("studio"); } },
      { id: "q-collection", title: "My Collection & Highlights", subtitle: "View editions and saved quotes", icon: <Sparkles className="h-3.5 w-3.5" />, action: () => { onClose(); onNavigate("collection"); } },
      { id: "q-market", title: "Secondary Market", subtitle: "Listings, floor offers, and sales", icon: <Tag className="h-3.5 w-3.5" />, action: () => { onClose(); onNavigate("market"); } },
      { id: "q-theme", title: "Toggle Light / Dark Theme", subtitle: "Switch reading appearance", icon: <Sun className="h-3.5 w-3.5" />, action: () => { onClose(); onToggleTheme(); } },
    ];
    quick
      .filter((x) => match(`${x.title} ${x.subtitle}`))
      .forEach((x) => items.push({ ...x, group: "Actions" }));

    return items;
  }, [q, posts, creators, series, listings, bounties, onClose, onOpenPost, onOpenCreator, onNavigate, onToggleTheme]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 p-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--muted)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "Enter" && results[0]) {
                e.preventDefault();
                results[0].action();
              }
            }}
            placeholder="Jump to articles, @creators, series, market, or actions..."
            className="flex-1 bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/70 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-[var(--border)]">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--muted)]">
              No matching articles, creators, or actions.
            </div>
          ) : (
            results.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {item.icon}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--fg)]">
                      {item.title}
                    </div>
                    <div className="truncate text-[11px] text-[var(--muted)]">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[var(--muted)]">
                  {item.group}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
