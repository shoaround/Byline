export interface StoryDraft {
  id: string;
  title: string;
  summary: string;
  slug: string;
  body: string;
  tags: string;
  priceGnot: string;
  maxSupply: string;
  coAuthor: string;
  coAuthorPct: string;
  citedPostIds: number[];
  citationPct: string;
  updatedAt: number;
}

const STORAGE_PREFIX = "byline-drafts-v1:";

function keyFor(walletAddr: string): string {
  return `${STORAGE_PREFIX}${walletAddr.trim().toLowerCase()}`;
}

export function loadDrafts(walletAddr: string): StoryDraft[] {
  if (typeof window === "undefined" || !walletAddr) return [];
  try {
    const raw = localStorage.getItem(keyFor(walletAddr));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as StoryDraft[]).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  } catch {
    return [];
  }
}

function saveAll(walletAddr: string, drafts: StoryDraft[]): void {
  if (typeof window === "undefined" || !walletAddr) return;
  try {
    localStorage.setItem(keyFor(walletAddr), JSON.stringify(drafts.slice(0, 25)));
  } catch {
    // ignore storage quota errors
  }
}

export function upsertDraft(walletAddr: string, draft: StoryDraft): StoryDraft[] {
  const existing = loadDrafts(walletAddr).filter((d) => d.id !== draft.id);
  const next = [draft, ...existing].sort((a, b) => b.updatedAt - a.updatedAt);
  saveAll(walletAddr, next);
  return next;
}

export function deleteDraft(walletAddr: string, draftId: string): StoryDraft[] {
  const next = loadDrafts(walletAddr).filter((d) => d.id !== draftId);
  saveAll(walletAddr, next);
  return next;
}

export function createDraftId(): string {
  return `draft-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function parseImportedMarkdown(raw: string): {
  title?: string;
  summary?: string;
  tags?: string;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (fmMatch) {
    const fm = fmMatch[1];
    const body = fmMatch[2].trim();
    const getField = (key: string) => {
      const m = fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
      if (!m) return undefined;
      return m[1].trim().replace(/^["']|["']$/g, "").replace(/^\[|\]$/g, "");
    };
    return {
      title: getField("title"),
      summary: getField("summary"),
      tags: getField("tags"),
      body,
    };
  }
  const h1Match = normalized.match(/^#\s+(.+)\n+([\s\S]*)$/);
  if (h1Match) {
    return {
      title: h1Match[1].trim(),
      body: h1Match[2].trim(),
    };
  }
  return { body: normalized };
}

export function exportDraftMarkdown(draft: {
  title: string;
  summary: string;
  tags: string;
  body: string;
}): void {
  if (typeof window === "undefined") return;
  const safeName =
    (draft.title || "byline-draft")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "byline-draft";
  const frontmatter = [
    "---",
    `title: "${(draft.title || "Untitled").replace(/"/g, '\\"')}"`,
    draft.summary ? `summary: "${draft.summary.replace(/"/g, '\\"')}"` : null,
    draft.tags ? `tags: [${draft.tags}]` : null,
    "---",
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");
  const blob = new Blob([`${frontmatter}${draft.body || ""}\n`], {
    type: "text/markdown;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName}.md`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
