import type { ReadingHighlight } from "@/types";

const KEY = "byline-highlights-v1";

function readAll(): Record<string, ReadingHighlight[]> {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, ReadingHighlight[]>) : {};
  } catch {
    return {};
  }
}

export function loadHighlights(addr?: string): ReadingHighlight[] {
  const bucket = addr || "guest";
  return readAll()[bucket] || [];
}

export function addHighlight(
  addr: string | undefined,
  item: Omit<ReadingHighlight, "id" | "createdAt">
): ReadingHighlight[] {
  const bucket = addr || "guest";
  const all = readAll();
  const list = all[bucket] || [];
  if (list.some((h) => h.postId === item.postId && h.quote === item.quote)) {
    return list;
  }
  const next: ReadingHighlight[] = [
    { ...item, id: `${item.postId}-${Date.now()}`, createdAt: Date.now() },
    ...list,
  ].slice(0, 200);
  all[bucket] = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function removeHighlight(addr: string | undefined, id: string): ReadingHighlight[] {
  const bucket = addr || "guest";
  const all = readAll();
  const next = (all[bucket] || []).filter((h) => h.id !== id);
  all[bucket] = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function exportHighlightsMarkdown(items: ReadingHighlight[]): string {
  const lines = ["# Saved Reading Highlights", ""];
  for (const h of items) {
    lines.push(`## ${h.postTitle} (@${h.authorHandle})`);
    lines.push("");
    lines.push(`> ${h.quote}`);
    lines.push("");
  }
  return lines.join("\n");
}
