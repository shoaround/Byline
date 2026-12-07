# Product Requirements Document (PRD): Byline

## 1. Overview
**Byline** is an on-chain creator hub, link-in-bio tip jar, and collectible Markdown publishing platform built natively on **Gno.land**.

- **Hackathon:** Gnome Tavern Hackathon | Gno.land (DoraHacks)
- **Surfaces:** Pure Gno Composable Package (`p/byline/svgcard`) + Stateful Gno Realm (`r/byline/hub`, native `gnoweb` `Render()`) + Progressive Web App (`web/`, React 19 + Vite + Tailwind v4 + Adena Wallet)
- **Design Philosophy:** Quiet, high-craft editorial typography on matte obsidian with zero platform fees and zero AI-slop UI clutter.

## 2. Problem Statement
Builders, writers, and community creators on Gno.land have no unified consumer hub to share their links, publish long-form devlogs or essays, receive direct GNOT tips with supporter messages, and monetize writing via collectible editions. Existing solutions on Gno are either raw recurring-billing primitives without content UI or 280-character global message boards.

## 3. Target Users
1. **Gno.land Builders & Hackathon Teams:** Publishing monthly public project updates, devlogs, and architecture notes (directly supporting Gnome Tavern Builder Retention milestones).
2. **Crypto Researchers & Essayists:** Publishing permanent Markdown articles with deterministic on-chain SVG collectible editions and automatic co-author/referrer revenue splits.
3. **Readers & Supporters:** Tipping creators directly in GNOT on a public Supporter Wall and collecting numbered article editions into their Gno wallet.

## 4. Core Features
### 4.1 Creator Hub & Link-in-Bio (`:u/<handle>`)
- Claim a unique lowercase handle (3 to 24 chars), display name, bio (max 280 chars), and up to 8 validated links (`https://`, `http://`, or `gno.land/`).
- Displays published articles, total earned GNOT, and native `gnoweb` link.

### 4.2 Direct Tip Jar & Supporter Wall
- 1-click GNOT tipping (`0.5`, `1`, `5`, or custom GNOT) with an optional supporter note (max 200 chars).
- 100% of attached `ugnot` forwards immediately to the creator in the same transaction; zero custody in the realm.

### 4.3 Collectible Markdown Publishing (`:p/<id>`)
- Publish Markdown articles with slug, title, summary, tags (up to 4), edition price (`0` = free, `>0` = paid), max supply (`0` = open, `>0` = limited), and optional co-author revenue split (up to 50% / 5000 bps).
- Collectors mint numbered receipts (`Edition #1 / 50`) with optional 5% referrer reward and automatic overpayment refund.

### 4.4 Deterministic On-Chain SVG Collectible Cards (`p/byline/svgcard`)
- Pure Gno package generating XSS-safe 640x400 obsidian-and-mint SVG cards with a deterministic 4x4 geometric stamp seeded by `author/slug#serial`.
- Importable by any third-party Gno realm for ecosystem composability.

## 5. Success Metrics (Hackathon & Builder Retention)
- **Hackathon Submission (Dec 18, 2026):** Live deployment on `onyx-1` testnet, 100% passing `gno test`, clean production web build, README, and demo video.
- **Builder Retention Targets:** 50+ unique addresses / 500+ direct realm tx by Month 3; 100+ unique addresses / 1,500+ tx by Month 6; at least 1 external realm importing `p/byline/svgcard` or `ResolveHandle`.
