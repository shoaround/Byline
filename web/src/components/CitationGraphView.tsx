import React, { useMemo } from "react";
import type { ArticlePost } from "@/types";

interface ArticleCitationGraphProps {
  currentPost: ArticlePost;
  hop1Posts: ArticlePost[];
  hop2Posts: ArticlePost[];
  citedByPosts: ArticlePost[];
  onOpenPost: (postId: number) => void;
}

interface GraphCol {
  label: string;
  posts: ArticlePost[];
}

export const ArticleCitationGraph: React.FC<ArticleCitationGraphProps> = ({
  currentPost,
  hop1Posts,
  hop2Posts,
  citedByPosts,
  onOpenPost,
}) => {
  const graph = useMemo(() => {
    const cols: GraphCol[] = [];
    if (hop2Posts.length > 0) cols.push({ label: "Hop-2 (25%)", posts: hop2Posts.slice(0, 4) });
    if (hop1Posts.length > 0) cols.push({ label: "Hop-1 (75%)", posts: hop1Posts.slice(0, 4) });
    cols.push({ label: "This Essay", posts: [currentPost] });
    if (citedByPosts.length > 0) cols.push({ label: "Cited By", posts: citedByPosts.slice(0, 4) });

    const nodeW = 210;
    const nodeH = 66;
    const colGap = 64;
    const padX = 16;
    const padY = 34;
    const rowGap = 18;
    const maxRows = Math.max(1, ...cols.map((c) => c.posts.length));
    const width = padX * 2 + cols.length * nodeW + Math.max(0, cols.length - 1) * colGap;
    const height = padY + maxRows * nodeH + Math.max(0, maxRows - 1) * rowGap + 18;

    const pos = new Map<number, { x: number; y: number; post: ArticlePost; colIdx: number }>();
    cols.forEach((col, colIdx) => {
      const x = padX + colIdx * (nodeW + colGap);
      const colHeight = col.posts.length * nodeH + Math.max(0, col.posts.length - 1) * rowGap;
      const startY = padY + (height - padY - 18 - colHeight) / 2;
      col.posts.forEach((p, rowIdx) => {
        const y = startY + rowIdx * (nodeH + rowGap);
        pos.set(p.id, { x, y, post: p, colIdx });
      });
    });

    const edges: Array<{ fromX: number; fromY: number; toX: number; toY: number; label: string }> = [];
    const curNode = pos.get(currentPost.id);
    if (curNode) {
      for (const h1 of hop1Posts) {
        const h1Node = pos.get(h1.id);
        if (!h1Node) continue;
        edges.push({
          fromX: h1Node.x + nodeW,
          fromY: h1Node.y + nodeH / 2,
          toX: curNode.x,
          toY: curNode.y + nodeH / 2,
          label: "75%",
        });
        for (const cid of h1.citedPostIds || []) {
          const h2Node = pos.get(cid);
          if (h2Node && h2Node.colIdx < h1Node.colIdx) {
            edges.push({
              fromX: h2Node.x + nodeW,
              fromY: h2Node.y + nodeH / 2,
              toX: h1Node.x,
              toY: h1Node.y + nodeH / 2,
              label: "25%",
            });
          }
        }
      }
      for (const cb of citedByPosts) {
        const cbNode = pos.get(cb.id);
        if (!cbNode) continue;
        edges.push({
          fromX: curNode.x + nodeW,
          fromY: curNode.y + nodeH / 2,
          toX: cbNode.x,
          toY: cbNode.y + nodeH / 2,
          label: "cites",
        });
      }
    }

    return { cols, width, height, nodeW, nodeH, padX, colGap, pos, edges };
  }, [currentPost, hop1Posts, hop2Posts, citedByPosts]);

  if (hop1Posts.length === 0 && citedByPosts.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 overflow-x-auto rounded-xl border border-[var(--border)] bg-[#141311] p-4">
      <svg
        viewBox={`0 0 ${graph.width} ${graph.height}`}
        className="w-full"
        style={{ minWidth: `${Math.min(graph.width, 520)}px` }}
        role="img"
        aria-label="Article Citation Graph"
      >
        {graph.cols.map((col, idx) => (
          <text
            key={col.label}
            x={graph.padX + idx * (graph.nodeW + graph.colGap)}
            y={18}
            fill="#A39E93"
            fontFamily="monospace"
            fontSize="10"
          >
            {col.label}
          </text>
        ))}

        {graph.edges.map((e, i) => {
          const mx = (e.fromX + e.toX) / 2;
          const my = (e.fromY + e.toY) / 2;
          return (
            <g key={i}>
              <path
                d={`M ${e.fromX} ${e.fromY} C ${mx} ${e.fromY}, ${mx} ${e.toY}, ${e.toX} ${e.toY}`}
                fill="none"
                stroke="#C84B31"
                strokeWidth="1.6"
                strokeOpacity="0.8"
              />
              <rect x={mx - 17} y={my - 9} width={34} height={17} rx={4} fill="#26231F" />
              <text
                x={mx}
                y={my + 3}
                textAnchor="middle"
                fill="#F8F6F1"
                fontFamily="monospace"
                fontSize="9"
              >
                {e.label}
              </text>
            </g>
          );
        })}

        {Array.from(graph.pos.values()).map(({ x, y, post }) => {
          const isCurrent = post.id === currentPost.id;
          return (
            <g
              key={post.id}
              onClick={() => {
                if (!isCurrent) onOpenPost(post.id);
              }}
              style={{ cursor: isCurrent ? "default" : "pointer" }}
            >
              <rect
                x={x}
                y={y}
                width={graph.nodeW}
                height={graph.nodeH}
                rx={10}
                fill={isCurrent ? "#231F1C" : "#1B1917"}
                stroke={isCurrent ? "#C84B31" : "#38342E"}
                strokeWidth={isCurrent ? 2 : 1}
              />
              <text x={x + 12} y={y + 20} fill="#C84B31" fontFamily="monospace" fontSize="10">
                #{post.id} · @{post.authorHandle}
              </text>
              <text x={x + 12} y={y + 39} fill="#F8F6F1" fontFamily="sans-serif" fontSize="11.5" fontWeight="700">
                {post.title.length > 24 ? `${post.title.slice(0, 21)}...` : post.title}
              </text>
              <text x={x + 12} y={y + 55} fill="#A39E93" fontFamily="monospace" fontSize="9.5">
                {isCurrent ? "Current Essay" : "Open Essay"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
