import { formatGnot } from "@/lib/gno";
import type { ArticlePost } from "@/types";

const SHARE_PALETTES = [
  { bg: "#1D1B18", shape1: "#C84B31", shape2: "#E6B86A", shape3: "#2E2B26", line: "#F4F1EA" },
  { bg: "#16241F", shape1: "#6DB892", shape2: "#E8E2D2", shape3: "#20342D", line: "#F4F1EA" },
  { bg: "#221D1A", shape1: "#D97757", shape2: "#A5B8A8", shape3: "#312A25", line: "#F6F4EE" },
];

function hashSlug(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = "";
  let lines = 0;
  let curY = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines++;
      if (lines >= maxLines) {
        ctx.fillText(`${line}...`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line, x, curY);
      line = words[i];
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

export function renderArticleShareCardDataUrl(post: ArticlePost, authorName: string): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const h = hashSlug(post.slug || post.title);
  const pal = SHARE_PALETTES[h % SHARE_PALETTES.length];

  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Right-side deterministic risograph artwork panel
  ctx.save();
  ctx.beginPath();
  ctx.rect(820, 36, 344, 558);
  ctx.clip();
  ctx.fillStyle = pal.shape3;
  ctx.fillRect(820, 36, 344, 558);
  ctx.fillStyle = pal.shape1;
  ctx.beginPath();
  ctx.arc(992, 260, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.shape2;
  ctx.fillRect(868, 390, 248, 96);
  ctx.fillStyle = pal.bg;
  ctx.beginPath();
  ctx.arc(992, 260, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Editorial border frame
  ctx.strokeStyle = "rgba(244,241,234,0.16)";
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 1128, 558);

  // Accent bar + brand mark
  ctx.fillStyle = pal.shape1;
  ctx.fillRect(72, 82, 42, 5);
  ctx.fillStyle = pal.line;
  ctx.font = "700 20px system-ui, sans-serif";
  ctx.fillText("BYLINE", 128, 92);

  // Title
  ctx.fillStyle = pal.line;
  ctx.font = "700 46px Georgia, serif";
  const afterTitle = wrapText(ctx, post.title, 72, 178, 705, 58, 3);

  // Summary
  if (post.summary) {
    ctx.fillStyle = "rgba(244,241,234,0.72)";
    ctx.font = "400 21px system-ui, sans-serif";
    wrapText(ctx, post.summary, 72, afterTitle + 20, 695, 32, 3);
  }

  // Bottom hairline + author medallion + stats
  ctx.strokeStyle = "rgba(244,241,234,0.14)";
  ctx.beginPath();
  ctx.moveTo(72, 498);
  ctx.lineTo(780, 498);
  ctx.stroke();

  // Initials medallion
  const initials = (authorName || post.authorHandle || "B").slice(0, 2).toUpperCase();
  ctx.fillStyle = pal.shape1;
  ctx.beginPath();
  ctx.arc(94, 542, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 15px system-ui, sans-serif";
  ctx.fillText(initials, 83, 547);

  ctx.fillStyle = pal.line;
  ctx.font = "600 20px system-ui, sans-serif";
  ctx.fillText(`${authorName} (@${post.authorHandle})`, 128, 548);

  const metaRight = `${post.priceUgnot > 0 ? formatGnot(post.priceUgnot) : "Free"} · ${post.mintedCount} collected`;
  ctx.fillStyle = pal.shape2;
  ctx.font = "600 18px monospace";
  const w = ctx.measureText(metaRight).width;
  ctx.fillText(metaRight, 780 - w, 548);

  return canvas.toDataURL("image/png");
}

export function downloadArticleShareCardPng(post: ArticlePost, authorName: string): void {
  const url = renderArticleShareCardDataUrl(post, authorName);
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  a.download = `${post.slug || `post-${post.id}`}-share-card.png`;
  a.click();
}

export function buildArticleMarkdownBadge(post: ArticlePost, articleUrl: string): string {
  return `[![${post.title} on Byline](https://byline.press/badge/${post.id})](${articleUrl})`;
}

export function exportArticleHtml(post: ArticlePost, body: string, authorName: string): void {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(post.title)}</title>
<style>
  body { max-width: 720px; margin: 48px auto; padding: 0 20px; font-family: Georgia, serif; line-height: 1.7; color: #171614; background: #F7F5F0; }
  h1 { font-size: 2.2rem; line-height: 1.15; margin-bottom: 0.5rem; }
  .meta { font-family: monospace; font-size: 0.85rem; color: #6E6A61; margin-bottom: 2rem; }
  pre { white-space: pre-wrap; font-family: inherit; }
</style>
</head>
<body>
  <h1>${esc(post.title)}</h1>
  <div class="meta">${esc(authorName)} (@${esc(post.authorHandle)}) · Block #${post.createdHeight}</div>
  <pre>${esc(body)}</pre>
</body>
</html>`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${post.slug || `post-${post.id}`}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
