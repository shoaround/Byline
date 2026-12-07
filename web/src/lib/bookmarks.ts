const STORAGE_PREFIX = "byline-bookmarks-v1:";

function keyFor(walletAddr?: string | null): string {
  return `${STORAGE_PREFIX}${(walletAddr || "guest").trim().toLowerCase()}`;
}

export function loadBookmarks(walletAddr?: string | null): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(keyFor(walletAddr));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(Number).filter((n) => Number.isFinite(n) && n > 0) : [];
  } catch {
    return [];
  }
}

export function toggleBookmark(walletAddr: string | null | undefined, postId: number): number[] {
  const existing = loadBookmarks(walletAddr);
  const next = existing.includes(postId)
    ? existing.filter((id) => id !== postId)
    : [postId, ...existing];
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(keyFor(walletAddr), JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }
  return next;
}
