const KEY = "byline-muted-v1";

export function loadMutedHandles(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

export function toggleMutedHandle(handle: string): string[] {
  const clean = handle.trim().toLowerCase().replace(/^@+/, "");
  const cur = loadMutedHandles();
  const exists = cur.includes(clean);
  const next = exists ? cur.filter((h) => h !== clean) : [...cur, clean];
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearMutedHandles(): string[] {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  return [];
}
