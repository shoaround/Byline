# Design System (DESIGN): Byline

See `brand.md` for full logo clear-space and exported kit details.

## 1. Visual Identity: Warm Newsprint (Light) + Archival Dark
- **Logo:** Folio Nib (`b`), concentric geometric lowercase `b` with 45-degree nib cut (`design/logos/concept-b-symbol.svg`).
- **Light Mode (Default):** Canvas `#F6F4EE`, Surface `#ECE8DD`, Ink `#161614`, Muted `#636058`, Vermilion Accent `#C84B31` (`#FFFFFF` text).
- **Dark Mode (`.dark` toggle):** Canvas `#141311`, Surface `#1E1C19`, Ink `#F4F1EA`, Muted `#9E988D`, Vermilion Accent `#E26348` (`#141311` text).
- **Hairline Borders:** `1px solid var(--border)`.

## 2. Typography
- **Display / Headings:** `Space Grotesk` (`600/700`, tight tracking)
- **UI / Body:** `Plus Jakarta Sans` (`400/500/600`, `1.85` line-height in article reader)
- **Data / Addresses / GNOT / Code:** `JetBrains Mono` with `tabular-nums`

## 3. Editorial & Anti-AI-Slop Rules
- Open editorial columns separated by clean hairline dividers rather than nested rounded cards.
- Zero uppercase micro-eyebrow labels, zero colored left accent borders, zero decorative glowing status dots, zero pill-shaped tags (`border-radius: 999px`), zero decorative icons on the landing page, and zero em-dashes.
- Deterministic on-chain SVG collectible card (`EditionCardPreview` + `p/byline/svgcard`) uses the Folio Nib mark and Warm Newsprint / Archival Dark palette.
