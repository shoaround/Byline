# Byline v3: DoraHacks Submission Pack & Demo Script

## 1. DoraHacks Form Fields

- **Project Name:** `Byline` *(No "Gno" prefix)*
- **Tagline:** On-chain Creator Hub, GRC721 Collectible Publishing, Citation Royalty Graph, and Editorial Collectives on Gno.land.
- **Live Testnet Realms (`onyx-1`):**
  - Core Hub: `https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub`
  - Collector Perks (Cross-Realm): `https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/perks`
  - Editorial Press Collectives (Cross-Realm): `https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/press`
  - Pure Packages: `p/.../byline/v3/splits`, `p/.../byline/v3/mdproof`, `p/.../byline/v3/svgcard`
- **Live Web App (Vercel):** `https://byline-ochre.vercel.app/`
- **Documentation & Legal Hub:** `https://byline-ochre.vercel.app/docs`
- **GitHub Repository:** `https://github.com/shoaround/Byline`

## 2. Short Description (DoraHacks)

Byline is a full-stack on-chain publishing protocol and consumer Creator Hub built natively for Gno.land (`onyx-1`).

Writers claim an on-chain Creator Hub (Link-in-Bio, 1-click direct GNOT Tip Jar, and Supporter Wall), publish Markdown essays with domain-separated SHA-256 revision hash chains, and mint transferable **GRC721 Swiss Editorial SVG Editions**.

What makes Byline uniquely Gno-native is its **Citation Royalty Graph** and composable multi-realm architecture:
- **Zero-Dust Citation Royalties (`p/byline/v3/splits` + `p/byline/v3/mdproof`):** Articles cite earlier works inline (`[[cite:1]]`). Because citations only point to lower post IDs, the graph is structurally a DAG (zero cycles). Collecting an edition atomically streams royalties upstream to cited authors, co-authors, and referrers with **0 ugnot dust lost** and **zero realm custody**.
- **Cross-Realm Composability (`r/byline/v3/perks` + `r/byline/v3/press`):** Third-party realms verify edition ownership via `hub.HasCollected` and `hub.IsSupporter` to gate perks, or curate multi-author Publication Issues with atomic editor + author splits.
- **Full Developer & AI Distribution:** Ships with `@byline/sdk`, `@byline/cli` (`byline publish`, `byline verify`), and a 7-tool `@byline/mcp` stdio server, backed by **48 passing Gno v3 unit & adversarial tests** and **6 live `onyx-1` SDK/MCP tests**.
- **Verified Multi-Wallet On-Chain Proof (`onyx-1` Block `1655779` & `1655782`):** Live 3-wallet atomic Citation Royalty split (`2,000,003 ugnot` -> `1,600,003` `@elena` + `250,000` `@marcus` + `150,000` `@clara`, 0 ugnot dust, 0 custody) plus live GRC721 `TransferFrom` (`@clara` -> `@elena`).

## 3. 90-Second 1080p Demo Video Shotlist

| Time | Screen | What to Show |
| :--- | :--- | :--- |
| **0:00 - 0:15** | Landing Page (`https://byline-ochre.vercel.app/`) | Show editorial hero, live 3-edition interactive switcher, and atomic payout simulator. |
| **0:15 - 0:30** | Connect Adena Wallet + `/explore` & `/@clara` | Connect Adena on `onyx-1`, open `@clara` Creator Hub, show Link-in-Bio tiles, Tip Jar, and Supporter Wall. |
| **0:30 - 0:50** | Article Reader + Collect GRC721 Edition | Open Article #1, click **Collect Edition**, sign live `onyx-1` tx in Adena, show minted GRC721 Swiss SVG print in `/collection` and click **Send/Gift** (`TransferFrom`). |
| **0:50 - 1:10** | Live `onyx.testnets.gno.land` Proof | Open `v3/hub`, `v3/perks`, and `v3/press` directly on `onyx.testnets.gno.land` showing live rendered Markdown, claimed perks, and Byline Quarterly Issue #1. |
| **1:10 - 1:30** | Terminal: `byline` CLI + `gno test` | Run `node packages/cli/bin/byline.mjs stats`, `byline verify 1` (showing `"valid": true` + SHA-256 `chainHash`), and show `48/48 gno test PASS` + `23/23 Playwright E2E PASS`. |
