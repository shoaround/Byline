import type { CreatorLink } from "@/types";

export interface ProfileMedia {
  avatarUrl?: string;
  bannerUrl?: string;
}

const STORAGE_PREFIX = "byline-profile-media:";
const MEDIA_EVENT = "byline-media-updated";

function keyFor(handle: string): string {
  return `${STORAGE_PREFIX}${handle.trim().toLowerCase()}`;
}

export function getLocalProfileMedia(handle: string): ProfileMedia {
  if (typeof window === "undefined" || !handle) return {};
  try {
    const raw = localStorage.getItem(keyFor(handle));
    return raw ? (JSON.parse(raw) as ProfileMedia) : {};
  } catch {
    return {};
  }
}

export function saveLocalProfileMedia(handle: string, patch: ProfileMedia): ProfileMedia {
  if (typeof window === "undefined" || !handle) return patch;
  const prev = getLocalProfileMedia(handle);
  const next: ProfileMedia = { ...prev, ...patch };
  if (patch.avatarUrl === "") delete next.avatarUrl;
  if (patch.bannerUrl === "") delete next.bannerUrl;
  localStorage.setItem(keyFor(handle), JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(MEDIA_EVENT, { detail: { handle: handle.toLowerCase() } }));
  return next;
}

export function resolveProfileMedia(handle: string, links?: CreatorLink[]): ProfileMedia {
  const local = getLocalProfileMedia(handle);
  let onChainAvatar = "";
  let onChainBanner = "";
  if (links) {
    for (const l of links) {
      const lbl = l.label.trim().toLowerCase();
      if (lbl === "__avatar") onChainAvatar = l.url;
      if (lbl === "__banner") onChainBanner = l.url;
    }
  }
  return {
    avatarUrl: local.avatarUrl || onChainAvatar || undefined,
    bannerUrl: local.bannerUrl || onChainBanner || undefined,
  };
}

export function filterVisibleLinks(links: CreatorLink[]): CreatorLink[] {
  return links.filter((l) => {
    const lbl = l.label.trim().toLowerCase();
    return lbl !== "__avatar" && lbl !== "__banner";
  });
}

export function subscribeProfileMedia(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(MEDIA_EVENT, cb);
  return () => window.removeEventListener(MEDIA_EVENT, cb);
}

export function resizeImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.85
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
