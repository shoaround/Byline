# Byline v4: DoraHacks Submission Pack & Demo Script

## 1. DoraHacks Form Fields

- **Project Name:** `Byline` *(No "Gno" prefix)*
- **Tagline:** Permanent On-Chain Publishing, GRC721 Collectible Editions, 2-Hop Citation Royalty Graph, Creator Memberships, Secondary Market, and Escrowed Bounties on Gno.land.
- **v4 Realms & Pure Packages (`g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38`):**
  - Core Hub: `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub` (v3 live on `onyx-1`; v4 ready for `gnoland-1` via `scripts/deploy-v4.mjs`)
  - Collector Perks (Cross-Realm): `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/perks`
  - Editorial Press Collectives (Cross-Realm): `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/press`
  - Secondary Edition Market (Cross-Realm): `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/market` (90/10 perpetual 2-hop royalties, offers, floor offers, sale history)
  - Research Bounties (Cross-Realm): `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/bounties` (escrowed GNOT commissions)
  - Pure Packages: `p/.../byline/v4/{avl,splits,mdproof,svgcard}`
- **Live Web App (Vercel):** `https://byline-ochre.vercel.app/`
- **Documentation & Legal Hub:** `https://byline-ochre.vercel.app/docs`
- **GitHub Repository:** `https://github.com/shoaround/Byline`
- **Media Assets:**
  - Banner (`1600x900`): `docs/byline-banner.png`
  - Video Thumbnail (`1280x720`): `docs/byline-thumbnail.png`
  - Flagship Demo Video (`1920x1080`, `180.80s`, `-14 LUFS` voiceover): `docs/byline-demo-v4.mp4`
  - Synced Narration Script: `docs/DEMO_SCRIPT.md` & `docs/ELEVENLABS_VOICEOVER.txt`

## 2. Short Description (DoraHacks)

Byline is a full-stack on-chain publishing protocol and consumer Creator Hub built natively for Gno.land.

Writers claim an on-chain Creator Hub (Link-in-Bio, 1-click GNOT Tip Jar, Patron Passes, Supporter Wall, and Followers), publish Markdown essays with domain-separated SHA-256 revision hash chains, configure per-wallet mint limits and collect windows, group essays into Multi-Part Series, and mint transferable **GRC721 Swiss Editorial SVG Editions**.

What makes Byline uniquely Gno-native is its **2-Hop Citation Royalty Graph** and composable multi-realm architecture:
- **2-Hop Transitive Citation Royalties (`p/byline/v4/splits` + `p/byline/v4/mdproof`):** Articles cite earlier works inline (`[[cite:1]]`). Because citations only point to lower post IDs, the graph is structurally a DAG (zero cycles). Collecting an edition atomically streams royalties upstream across 2 hops (75% Hop-1 direct sources, 25% Hop-2 upstream ancestors) with **0 ugnot dust lost** and **zero realm custody**.
- **Full O(log N) AVL Storage & Strict GRC721 (`p/byline/v4/avl` + `p/byline/v4/svgcard`):** All 5 v4 realms use self-balancing AVL trees with `BurnEdition` storage-deposit reclamation and strict `data:application/json;base64,...` `TokenURIOf` metadata.
- **Non-Custodial Secondary Market & Escrowed Bounties (`r/byline/v4/market` + `r/byline/v4/bounties`):** Enforces 90% seller / 10% perpetual 2-hop creator royalties across listings, edition-specific offers, article-wide floor offers, and on-chain sale history, alongside escrowed GNOT research commissions.
- **Cross-Realm Composability (`r/byline/v4/perks` + `r/byline/v4/press`):** Third-party realms verify edition ownership via `hub.HasCollected`, `hub.IsSupporter`, and `hub.IsActiveMember` to gate perks or curate multi-author Publication Issues with atomic splits.
- **Full Developer & AI Distribution:** Ships with `@byline/sdk`, `@byline/cli` (`byline publish`, `byline rss`, `byline verify`), and a **12-tool `@byline/mcp` stdio server**, backed by **15/15 passing Gno v4 test & lint suites**, **29/29 Playwright E2E tests**, and **2/2 live MCP tests**.

## 3. 3-Minute 1080p Multi-Actor Flagship Demo Shotlist (`docs/byline-demo-v4.mp4`, `180.80s`)

| Time | Actor | Screen & Features Shown |
| :--- | :--- | :--- |
| **0:00 - 0:20** | Reader (`@marcus`) | **Explore (`/explore`):** `Following` vs `All Essays`, topic chips, `Most Collected` sort, and `Ctrl+K` Command Palette. |
| **0:20 - 0:42** | Creator (`@clara`) | **Studio (`/studio`):** Markdown editor with `[[cite:1]]` and **Publish Story Modal** (price, max supply, per-wallet cap, collect window, co-author split, cover URL, Series, member-free). |
| **0:42 - 1:01** | Creator (`@clara`) | **Stories (`/stories`):** Earnings, CSV export, Patron Pass config, **Active Members Modal**, **Collectors Roster Modal**, Series, Pin, Close Collect. |
| **1:01 - 1:14** | Patron (`@marcus`) | **Creator Hub (`/@clara`):** Follow, Patron Pass, **Tip Creator Modal**, **Followers Modal**, `Series` and `Collected` tabs. |
| **1:14 - 1:34** | Reader (`@marcus`) | **Reader (`/p/1`):** Series Banner, **Revision History `v1 -> v2` Diff Modal**, Collector Perks, Margin Notes, and **`1200x630` Share Card PNG Modal**. |
| **1:34 - 2:00** | `@elena`, `@marcus`, `@clara` | **2-Hop Citation DAG:** In-Article Citation Graph SVG (`Hop-1 75%`, `Hop-2 25%`), Pinned Note/Reply, and **Collect Edition Modal** (Swiss GRC721 SVG, batch `+`, gift `@clara`). |
| **2:00 - 2:07** | Curator | **Press (`/press`):** `Byline Quarterly` Editorial Collective and curated multi-author Issue 01. |
| **2:07 - 2:28** | Seller -> Buyer | **Market (`/market`):** Seller (`@clara` `Reprice`/`Cancel`) switching to Buyer (`@marcus` `Buy`, Floor Prices, Active Offers, Article-Wide Floor Offers, Secondary Sales). |
| **2:28 - 2:37** | Sponsor / Researcher | **Bounties (`/bounties`):** Escrowed Research Bounty #1, submitted essay, anti-rugpull locks, and 2-hop payout. |
| **2:37 - 3:01** | Collector / Dev | **Collection (`/collection`), Activity Bell & Docs (`/docs`):** **`Verify Proof` Modal**, **`Inspect JSON` Modal**, `Highlights`, live Activity Bell, and `/docs` (`@byline/sdk`, `@byline/cli`, 12-tool `@byline/mcp`). |
