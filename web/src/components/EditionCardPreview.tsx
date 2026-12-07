import React, { useRef, useState } from "react";
import { formatGnot, shortAddr } from "@/lib/gno";

interface EditionCardPreviewProps {
  tokenId?: number;
  title: string;
  authorHandle: string;
  slug: string;
  serial: number;
  maxSupply: number;
  priceUgnot: number;
  collectorAddr: string;
  blockHeight: number;
  dark?: boolean;
}

function hashFNV1a(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const ART_PALETTES = [
  { band: "#C84B31", secondary: "#171614", soft: "#E7DFD0", highlight: "#F6F4EE" },
  { band: "#1E3A2F", secondary: "#C84B31", soft: "#DDE5DF", highlight: "#F6F4EE" },
  { band: "#231F1C", secondary: "#D97757", soft: "#E6DFD3", highlight: "#E6B86A" },
];

/**
 * Museum-grade Swiss editorial collectible card with deterministic generative print art,
 * registration marks, press-proof barcode, and subtle tactile 3D tilt + sheen on hover.
 */
export const EditionCardPreview: React.FC<EditionCardPreviewProps> = ({
  tokenId = 1,
  title,
  authorHandle,
  slug,
  serial,
  maxSupply,
  priceUgnot,
  collectorAddr,
  dark = false,
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const seed = hashFNV1a(`${authorHandle}/${slug}#${serial}`);
  const art = ART_PALETTES[seed % ART_PALETTES.length];
  const variant = (seed >>> 3) % 3;

  const serialPadded = String(serial).padStart(3, "0");
  const editionLabel =
    maxSupply > 0
      ? `NO. ${serialPadded} / ${String(maxSupply).padStart(3, "0")}`
      : `NO. ${serialPadded} / OPEN`;
  const priceLabel = priceUgnot > 0 ? formatGnot(priceUgnot) : "FREE";

  const p = dark
    ? {
        bg: "#161513",
        panel: "#1E1C19",
        stroke: "rgba(244,241,234,0.14)",
        ink: "#F4F1EA",
        muted: "#9A9489",
        accent: "#E26348",
        badgeBg: "#F4F1EA",
        badgeFg: "#141311",
      }
    : {
        bg: "#F8F6F1",
        panel: "#EFECE3",
        stroke: "rgba(23,22,20,0.14)",
        ink: "#171614",
        muted: "#6B675E",
        accent: "#C84B31",
        badgeBg: "#171614",
        badgeFg: "#F8F6F1",
      };

  // Split title into up to 3 lines for left column (max ~20 chars per line)
  const trimmedTitle = title.trim() || "Untitled Edition";
  const words = trimmedTitle.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length <= 21) {
      current = (current + " " + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === 2) break;
    }
  }
  if (current && lines.length < 3) {
    lines.push(current.length > 21 ? current.slice(0, 18) + "..." : current);
  }

  // Deterministic micro press-proof barcode bars
  const bars: Array<{ x: number; w: number }> = [];
  let bx = 434;
  for (let i = 0; i < 20; i++) {
    const bit = (seed >>> (i % 24)) & 1;
    const w = bit ? 4 : 2;
    bars.push({ x: bx, w });
    bx += w + 3;
  }

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="relative overflow-hidden rounded-xl transition-transform duration-200 ease-out will-change-transform"
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 640 400"
        className="block w-full h-auto"
        role="img"
        aria-label={`Byline collectible edition ${editionLabel} for ${trimmedTitle}`}
      >
        <defs>
          <clipPath id={`art-clip-${seed}`}>
            <rect x="412" y="20" width="208" height="296" rx="10" />
          </clipPath>
          <pattern
            id={`dots-${seed}`}
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="0.9" fill={p.ink} opacity="0.08" />
          </pattern>
        </defs>

        {/* Card Base & Fine Paper Grain Pattern */}
        <rect width="640" height="400" fill={p.bg} />
        <rect width="640" height="400" fill={`url(#dots-${seed})`} />

        {/* Subtle Inner Architectural Frame */}
        <rect
          x="12"
          y="12"
          width="616"
          height="376"
          rx="12"
          fill="none"
          stroke={p.stroke}
          strokeWidth="1"
        />

        {/* Swiss Print Corner Registration Marks */}
        <g stroke={p.ink} strokeWidth="1" opacity="0.28">
          <path d="M 22 28 V 22 H 28" fill="none" />
          <path d="M 612 22 H 618 V 28" fill="none" />
          <path d="M 22 372 V 378 H 28" fill="none" />
          <path d="M 612 378 H 618 V 372" fill="none" />
        </g>

        {/* Top Left Brand Mark + Serial Stamp */}
        <g transform="translate(32, 30) scale(0.115)">
          <path
            fillRule="evenodd"
            fill={p.ink}
            d="M 60 32 L 104 54 L 104 92.4 A 68 68 0 1 1 60 156 Z M 128 128 A 28 28 0 1 0 128 184 A 28 28 0 1 0 128 128 Z"
          />
        </g>
        <text
          x="66"
          y="50"
          fill={p.ink}
          fontFamily="Space Grotesk, sans-serif"
          fontSize="16"
          fontWeight="700"
          letterSpacing="-0.4"
        >
          Byline
        </text>

        {/* Edition Serial Stamp */}
        <rect x="250" y="31" width="142" height="26" rx="6" fill={p.badgeBg} />
        <text
          x="321"
          y="48"
          textAnchor="middle"
          fill={p.badgeFg}
          fontFamily="JetBrains Mono, monospace"
          fontSize="11"
          fontWeight="600"
        >
          {editionLabel}
        </text>

        {/* Divider */}
        <line x1="34" y1="76" x2="392" y2="76" stroke={p.stroke} strokeWidth="1" />

        {/* Editorial Headline (Up to 3 crisp lines) */}
        {lines.map((line, i) => (
          <text
            key={i}
            x="34"
            y={128 + i * 38}
            fill={p.ink}
            fontFamily="Space Grotesk, sans-serif"
            fontSize="30"
            fontWeight="700"
            letterSpacing="-0.8"
          >
            {line}
          </text>
        ))}

        {/* Author Byline */}
        <text
          x="34"
          y="258"
          fill={p.accent}
          fontFamily="JetBrains Mono, monospace"
          fontSize="13"
          fontWeight="600"
        >
          @{authorHandle}
        </text>
        <text
          x="34"
          y="280"
          fill={p.muted}
          fontFamily="JetBrains Mono, monospace"
          fontSize="11"
        >
          /{slug.slice(0, 32)}
        </text>

        {/* Right Sculptural Swiss Print Art Panel */}
        <g clipPath={`url(#art-clip-${seed})`}>
          <rect x="412" y="20" width="208" height="296" fill={art.secondary} />

          {variant === 0 && (
            <g>
              <circle cx="516" cy="128" r="92" fill={art.band} />
              <circle cx="516" cy="128" r="42" fill={art.secondary} />
              <rect x="412" y="218" width="208" height="98" fill={art.soft} />
              <circle cx="566" cy="264" r="28" fill={art.band} />
              <line x1="436" y1="246" x2="520" y2="246" stroke={art.secondary} strokeWidth="6" />
              <line x1="436" y1="264" x2="492" y2="264" stroke={art.secondary} strokeWidth="6" />
            </g>
          )}

          {variant === 1 && (
            <g>
              <rect x="412" y="20" width="104" height="296" fill={art.band} />
              <circle cx="516" cy="168" r="78" fill={art.soft} />
              <circle cx="516" cy="168" r="32" fill={art.secondary} />
              <rect x="440" y="44" width="152" height="14" fill={art.highlight} opacity="0.85" />
              <rect x="440" y="276" width="90" height="10" fill={art.highlight} opacity="0.65" />
            </g>
          )}

          {variant === 2 && (
            <g>
              <path d="M 412 180 Q 516 70 620 180 L 620 316 L 412 316 Z" fill={art.band} />
              <circle cx="516" cy="108" r="46" fill={art.highlight} />
              <circle cx="516" cy="242" r="54" fill={art.secondary} />
              <circle cx="516" cy="242" r="20" fill={art.highlight} />
            </g>
          )}

          {/* Subtle serial watermark inside art panel */}
          <text
            x="604"
            y="302"
            textAnchor="end"
            fill={art.highlight}
            opacity="0.55"
            fontFamily="JetBrains Mono, monospace"
            fontSize="10"
          >
            #{tokenId}
          </text>
        </g>

        {/* Bottom Ledger Strip */}
        <line x1="34" y1="330" x2="606" y2="330" stroke={p.stroke} strokeWidth="1" />

        <text x="34" y="352" fill={p.muted} fontFamily="JetBrains Mono, monospace" fontSize="10">
          COLLECTOR
        </text>
        <text x="34" y="370" fill={p.ink} fontFamily="JetBrains Mono, monospace" fontSize="12">
          {shortAddr(collectorAddr)}
        </text>

        <line x1="218" y1="342" x2="218" y2="374" stroke={p.stroke} strokeWidth="1" />

        <text x="236" y="352" fill={p.muted} fontFamily="JetBrains Mono, monospace" fontSize="10">
          PRICE
        </text>
        <text
          x="236"
          y="370"
          fill={p.accent}
          fontFamily="JetBrains Mono, monospace"
          fontSize="12"
          fontWeight="700"
        >
          {priceLabel}
        </text>

        <line x1="392" y1="342" x2="392" y2="374" stroke={p.stroke} strokeWidth="1" />

        {/* Press-proof deterministic micro barcode */}
        <g fill={p.ink} opacity="0.65">
          {bars.map((bar, idx) => (
            <rect key={idx} x={bar.x} y="346" width={bar.w} height="24" />
          ))}
        </g>
      </svg>

      {/* Subtle Interactive Specular Sheen on Hover */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16), transparent 55%)`,
        }}
      />
    </div>
  );
};
