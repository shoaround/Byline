import React, { useEffect, useState } from "react";
import { resolveProfileMedia, subscribeProfileMedia } from "@/lib/profileMedia";
import type { CreatorLink } from "@/types";

interface CreatorAvatarProps {
  handle: string;
  displayName: string;
  size?: "sm" | "md" | "lg" | "xl";
  avatarUrl?: string;
  links?: CreatorLink[];
}

const AVATAR_STYLES = [
  { bg: "#C84B31", fg: "#FFFFFF" },
  { bg: "#214034", fg: "#F4F1EA" },
  { bg: "#2B2620", fg: "#E6B86A" },
  { bg: "#4A3728", fg: "#F6F4EE" },
  { bg: "#243447", fg: "#F4F1EA" },
];

const SIZE_MAP = {
  sm: "h-7 w-7 text-[11px]",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
  xl: "h-20 w-20 text-2xl",
};

export const CreatorAvatar: React.FC<CreatorAvatarProps> = ({
  handle,
  displayName,
  size = "md",
  avatarUrl,
  links,
}) => {
  const [, setTick] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    return subscribeProfileMedia(() => {
      setImgFailed(false);
      setTick((t) => t + 1);
    });
  }, []);

  const resolved = avatarUrl || resolveProfileMedia(handle, links).avatarUrl;

  let sum = 0;
  for (let i = 0; i < handle.length; i++) sum += handle.charCodeAt(i);
  const style = AVATAR_STYLES[sum % AVATAR_STYLES.length];
  const initials = (displayName || handle)
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (resolved && !imgFailed) {
    return (
      <img
        src={resolved}
        alt={displayName || handle}
        onError={() => setImgFailed(true)}
        className={`inline-block shrink-0 rounded-full object-cover select-none ${SIZE_MAP[size]}`}
      />
    );
  }

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold select-none ${SIZE_MAP[size]}`}
      style={{ backgroundColor: style.bg, color: style.fg }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};
