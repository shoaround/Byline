import React, { useState } from "react";

interface ArticleCoverProps {
  slug: string;
  title?: string;
  coverUrl?: string;
  className?: string;
}

const PALETTES = [
  { bg: "#1D1B18", shape1: "#C84B31", shape2: "#E6B86A", shape3: "#2E2B26", line: "#F4F1EA" },
  { bg: "#16241F", shape1: "#6DB892", shape2: "#E8E2D2", shape3: "#20342D", line: "#F4F1EA" },
  { bg: "#ECE6D8", shape1: "#C84B31", shape2: "#171614", shape3: "#DFD7C5", line: "#171614" },
  { bg: "#221D1A", shape1: "#D97757", shape2: "#A5B8A8", shape3: "#312A25", line: "#F6F4EE" },
  { bg: "#E7ECE8", shape1: "#254437", shape2: "#C84B31", shape3: "#D5E0D7", line: "#171614" },
];

function hashSlug(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Generates bespoke, art-directed editorial risograph cover artwork per article slug
 * so every post card and reader hero carries strong visual presence.
 */
export const ArticleCover: React.FC<ArticleCoverProps> = ({
  slug,
  title = "Article cover",
  coverUrl = "",
  className = "",
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const validCover = coverUrl.startsWith("https://") && !imgFailed;

  if (validCover) {
    return (
      <img
        src={coverUrl}
        alt={title}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`block w-full h-full object-cover ${className}`}
      />
    );
  }

  const h = hashSlug(slug || title);
  const pal = PALETTES[h % PALETTES.length];
  const variant = h % 3;

  return (
    <svg
      viewBox="0 0 800 450"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      className={`block w-full h-full ${className}`}
      role="img"
      aria-label={title}
    >
      <rect width="800" height="450" fill={pal.bg} />

      {/* Subtle architectural grid lines */}
      <g opacity="0.11" stroke={pal.line} strokeWidth="1">
        <line x1="0" y1="150" x2="800" y2="150" />
        <line x1="0" y1="300" x2="800" y2="300" />
        <line x1="200" y1="0" x2="200" y2="450" />
        <line x1="400" y1="0" x2="400" y2="450" />
        <line x1="600" y1="0" x2="600" y2="450" />
      </g>

      {variant === 0 && (
        <g>
          <circle cx="560" cy="225" r="165" fill={pal.shape3} />
          <circle cx="520" cy="225" r="118" fill={pal.shape1} />
          <path d="M 110 95 H 340 V 355 H 110 Z" fill={pal.shape3} />
          <path d="M 160 145 H 390 V 175 H 160 Z" fill={pal.shape2} />
          <path d="M 160 205 H 310 V 225 H 160 Z" fill={pal.line} opacity="0.85" />
          <circle cx="520" cy="225" r="44" fill={pal.bg} />
        </g>
      )}

      {variant === 1 && (
        <g>
          <rect x="88" y="76" width="260" height="298" rx="130" fill={pal.shape3} />
          <circle cx="490" cy="195" r="120" fill={pal.shape1} />
          <rect x="370" y="255" width="320" height="118" rx="16" fill={pal.shape2} />
          <circle cx="218" cy="225" r="56" fill={pal.shape1} />
          <rect x="412" y="298" width="160" height="14" fill={pal.bg} opacity="0.85" />
          <rect x="412" y="324" width="96" height="10" fill={pal.bg} opacity="0.55" />
        </g>
      )}

      {variant === 2 && (
        <g>
          <path d="M 0 340 Q 260 150 520 270 T 800 130 L 800 450 L 0 450 Z" fill={pal.shape3} />
          <circle cx="240" cy="170" r="88" fill={pal.shape1} />
          <rect x="440" y="96" width="248" height="248" rx="24" fill={pal.shape2} />
          <circle cx="564" cy="220" r="64" fill={pal.bg} />
          <circle cx="564" cy="220" r="24" fill={pal.shape1} />
        </g>
      )}

      {/* Subtle Folio Nib watermark stamp */}
      <g transform="translate(724, 382) scale(0.16)" opacity="0.45">
        <path
          fillRule="evenodd"
          fill={pal.line}
          d="M 60 32 L 104 54 L 104 92.4 A 68 68 0 1 1 60 156 Z M 128 128 A 28 28 0 1 0 128 184 A 28 28 0 1 0 128 128 Z"
        />
      </g>
    </svg>
  );
};
