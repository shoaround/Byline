import React, { useMemo, useState } from "react";
import { ArrowUpRight, ExternalLink, GitBranch } from "lucide-react";
import { formatGnot } from "@/lib/gno";
import type { ArticlePost } from "@/types";

interface CitationGraphViewProps {
  posts: ArticlePost[];
  gnowebGraphUrl: string;
  onOpenPost: (postId: number) => void;
}

export const CitationGraphView: React.FC<CitationGraphViewProps> = ({
  posts,
  gnowebGraphUrl,
  onOpenPost,
}) => {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const effectiveSelectedId =
    selectedId ?? posts.find((p) => (p.citedPostIds?.length || 0) > 0)?.id ?? posts[0]?.id ?? null;

  const layout = useMemo(() => {
    const visible = posts.slice(0, 16);
    const byId = new Map(visible.map((p) => [p.id, p]));
    const depthOf = new Map<number, number>();
    const getDepth = (id: number, seen = new Set<number>()): number => {
      if (depthOf.has(id)) return depthOf.get(id)!;
      if (seen.has(id)) return 0;
      seen.add(id);
      const p = byId.get(id);
      if (!p || !p.citedPostIds?.length) {
        depthOf.set(id, 0);
        return 0;
      }
      let maxParent = 0;
      for (const cid of p.citedPostIds) {
        if (byId.has(cid)) {
          maxParent = Math.max(maxParent, getDepth(cid, seen) + 1);
        }
      }
      depthOf.set(id, Math.min(maxParent, 2));
      return Math.min(maxParent, 2);
    };

    const cols: ArticlePost[][] = [[], [], []];
    for (const p of visible) {
      cols[getDepth(p.id)].push(p);
    }
    const maxRows = Math.max(1, cols[0].length, cols[1].length, cols[2].length);
    const width = 920;
    const height = Math.max(320, 72 + maxRows * 104);
    const nodePos = new Map<number, { x: number; y: number; post: ArticlePost }>();

    cols.forEach((colPosts, colIdx) => {
      const x = 36 + colIdx * 300;
      colPosts.forEach((p, rowIdx) => {
        const y = 44 + rowIdx * 102;
        nodePos.set(p.id, { x, y, post: p });
      });
    });

    const edges: Array<{ from: number; to: number; pct: string }> = [];
    for (const p of visible) {
      const cids = p.citedPostIds || [];
      if (!cids.length) continue;
      const eachPct = p.citationBps ? (p.citationBps / 100 / cids.length).toFixed(1).replace(/\.0$/, "") : "0";
      for (const cid of cids) {
        if (nodePos.has(cid)) {
          edges.push({ from: p.id, to: cid, pct: `${eachPct}%` });
        }
      }
    }
    return { width, height, nodePos, edges, byId };
  }, [posts]);

  const activePost = effectiveSelectedId ? layout.byId.get(effectiveSelectedId) || posts.find((p) => p.id === effectiveSelectedId) : null;
  const activeCited = (activePost?.citedPostIds || []).map((id) => posts.find((p) => p.id === id)).filter(Boolean) as ArticlePost[];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border)] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)]">
            Citation Royalty DAG
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Live 2-hop upstream royalty topology across published Byline articles. Click any node to inspect flows.
          </p>
        </div>
        <a
          href={gnowebGraphUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] px-3.5 py-2 font-mono text-xs text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
        >
          gnoweb :graph
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-12 text-center text-sm text-[var(--muted)]">
          No articles published yet to graph.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[#141311] p-4">
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="w-full min-w-[640px]"
              role="img"
              aria-label="Byline Citation Royalty DAG"
            >
              {layout.edges.map((edge, idx) => {
                const src = layout.nodePos.get(edge.from);
                const dst = layout.nodePos.get(edge.to);
                if (!src || !dst) return null;
                const x1 = src.x;
                const y1 = src.y + 38;
                const x2 = dst.x + 252;
                const y2 = dst.y + 38;
                const mx = (x1 + x2) / 2;
                const highlighted = effectiveSelectedId === edge.from || effectiveSelectedId === edge.to;
                return (
                  <g key={`${edge.from}-${edge.to}-${idx}`}>
                    <path
                      d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={highlighted ? "#C84B31" : "#4A443B"}
                      strokeWidth={highlighted ? 2.4 : 1.5}
                      strokeOpacity={highlighted ? 0.95 : 0.65}
                    />
                    <rect x={mx - 18} y={(y1 + y2) / 2 - 10} width={36} height={18} rx={4} fill={highlighted ? "#C84B31" : "#26231F"} />
                    <text
                      x={mx}
                      y={(y1 + y2) / 2 + 3}
                      textAnchor="middle"
                      fill="#F8F6F1"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {edge.pct}
                    </text>
                  </g>
                );
              })}

              {Array.from(layout.nodePos.values()).map(({ x, y, post }) => {
                const isSelected = effectiveSelectedId === post.id;
                return (
                  <g
                    key={post.id}
                    onClick={() => setSelectedId(post.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={252}
                      height={76}
                      rx={10}
                      fill={isSelected ? "#231F1C" : "#1B1917"}
                      stroke={isSelected ? "#C84B31" : "#38342E"}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    <text x={x + 14} y={y + 22} fill="#C84B31" fontFamily="monospace" fontSize="10">
                      #{post.id} · @{post.authorHandle}
                    </text>
                    <text x={x + 14} y={y + 42} fill="#F8F6F1" fontFamily="sans-serif" fontSize="12" fontWeight="700">
                      {post.title.length > 27 ? `${post.title.slice(0, 24)}...` : post.title}
                    </text>
                    <text x={x + 14} y={y + 60} fill="#A39E93" fontFamily="monospace" fontSize="10">
                      {post.citationEarnedUgnot ? `Earned ${formatGnot(post.citationEarnedUgnot)}` : `${post.mintedCount} collected`}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <aside className="lg:col-span-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            {activePost ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 font-mono text-xs text-[var(--accent)]">
                  <GitBranch className="h-3.5 w-3.5" />
                  Article #{activePost.id}
                </div>
                <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                  {activePost.title}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  By @{activePost.authorHandle} · {activePost.mintedCount} collected ·{" "}
                  {activePost.citationBps ? `${(activePost.citationBps / 100).toFixed(0)}% upstream share` : "Original root work"}
                </p>

                {activeCited.length > 0 && (
                  <div className="border-t border-[var(--border)] pt-3">
                    <div className="mb-2 text-xs font-semibold text-[var(--fg)]">Upstream Citations</div>
                    <div className="space-y-1.5">
                      {activeCited.map((cp) => (
                        <button
                          key={cp.id}
                          type="button"
                          onClick={() => setSelectedId(cp.id)}
                          className="flex w-full items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-left text-xs hover:border-[var(--accent)] cursor-pointer"
                        >
                          <span className="truncate font-medium text-[var(--fg)]">
                            #{cp.id} {cp.title}
                          </span>
                          <span className="font-mono text-[var(--muted)]">@{cp.authorHandle}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => onOpenPost(activePost.id)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                >
                  Read Article
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <p className="text-sm text-[var(--muted)]">Select an article node in the graph.</p>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
