# Brand Identity: Byline

**One-liner:** On-chain creator hubs, link-in-bio tip jars, and collectible Markdown publishing on Gno.land.

## 1. Logo Mark: Folio Nib (`b`)
- **Concept:** Concentric lowercase geometric `b` with a 45-degree fountain-pen nib cut on the ascender and an `evenodd` circular ink counter (`viewBox="0 0 256 256"`, 100/100 SVG audit score).
- **Master & Kit:** `design/logos/concept-b-symbol.svg` and exported variants in `design/logos/kit/` (black, white, vermilion `#C84B31`, square, app-icon, `favicon.ico`, `favicon.svg`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`).
- **Clear Space:** Minimum padding equal to the diameter of the inner counter (`56px` on a `256px` canvas). Minimum render size: `16px`.

## 2. Color System: Warm Newsprint (Light Default) + Archival Dark Mode

### Light Mode (`:root`, default)
- `--bg`: `#F6F4EE` (Warm Newsprint Paper)
- `--surface`: `#ECE8DD` (Elevated Paper Card)
- `--fg`: `#161614` (Charcoal Press Ink)
- `--fg-body`: `#2C2B27` (Editorial Body Ink)
- `--muted`: `#636058` (Warm Graphite)
- `--accent`: `#C84B31` (Vermilion Press Accent)
- `--accent-fg`: `#FFFFFF`
- `--border`: `rgba(22, 22, 20, 0.13)`

### Dark Mode (`.dark`, user toggle persisted in `localStorage`)
- `--bg`: `#141311` (Warm Archival Charcoal)
- `--surface`: `#1E1C19` (Elevated Archival Slate)
- `--fg`: `#F4F1EA` (Warm Paper Ink)
- `--fg-body`: `#D6D1C7` (Soft Editorial Cream)
- `--muted`: `#9E988D` (Warm Stone)
- `--accent`: `#E26348` (Luminous Vermilion)
- `--accent-fg`: `#141311`
- `--border`: `rgba(244, 241, 234, 0.12)`

## 3. Typography
- **Display & Article Headlines:** `Space Grotesk` (500/600/700, tight tracking)
- **UI & Body:** `Plus Jakarta Sans` (400/500/600/700)
- **Addresses, GNOT Amounts, Block Heights, Code:** `JetBrains Mono` (`tabular-nums`)

## 4. Tone & Usage Rules
- Quiet, literary, direct, zero hype.
- Open editorial columns separated by hairline dividers rather than nested card boxes.
- Zero uppercase eyebrow micro-labels, zero pill badges, zero glowing status dots, zero em-dashes.
