# Byline v3

**Permanent On-Chain Publishing, Creator Hubs, GRC721 Collectible Editions, Citation Royalty Graph, and Editorial Collectives on Gno.land (`onyx-1`).**

Byline combines the distraction-free reading and writing craft of Medium with the on-chain permanence and collectibility of Mirror. Creators claim an on-chain Creator Hub (bio, structured social links, direct GNOT Tip Jar, and live Supporter Wall), write long-form Markdown essays with hash-chained SHA-256 provenance, mint transferable **GRC721 deterministic SVG Editions**, and automatically stream zero-dust **Citation Royalties** upstream whenever downstream articles cite prior work.

- **Live Testnet Core Realm (`gnoweb`):** https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub
- **Live Web App:** https://byline-ochre.vercel.app/
- **Documentation & Legal Hub:** https://byline-ochre.vercel.app/docs

## Product Preview

| Explore Feed & On-Chain Editions | Collect GRC721 SVG Edition & Citation Split | Editorial Collectives & Issues |
| :---: | :---: | :---: |
| ![Explore Feed](./web/public/docs/explore.png) | ![Collect Edition](./web/public/docs/collect.png) | ![Editorial Collectives](./web/public/docs/issues.png) |

---

## Live `onyx-1` Testnet Deployments (All HTTP 200 Verified)

Namespace: `g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38`

| Module | Type | Live `gnoweb` URL | Role |
| :--- | :--- | :--- | :--- |
| **`p/byline/v3/splits`** | Pure Package | https://onyx.testnets.gno.land/p/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/splits | Reusable zero-dust integer basis-points payout engine (`sum == total`, overflow guard) |
| **`p/byline/v3/mdproof`** | Pure Package | https://onyx.testnets.gno.land/p/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/mdproof | Domain-separated SHA-256 article hashing, revision hash-chaining, `[[cite:N]]` parser, strict URL sanitizer |
| **`p/byline/v3/svgcard`** | Pure Package | https://onyx.testnets.gno.land/p/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/svgcard | Deterministic Swiss Editorial Print SVG generator, GRC721 base64 `TokenURI`, and SVG Citation Graph |
| **`r/byline/v3/hub`** | Core Realm | https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub | Creator Hubs, Markdown Publishing, GRC721 Editions, Citation Royalties, Edition-Gated Collector Notes |
| **`r/byline/v3/perks`** | Consumer Realm | https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/perks | Cross-realm collector & supporter gates (`hub.HasCollected` + `hub.IsSupporter`) |
| **`r/byline/v3/press`** | Collective Realm | https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/press | Cross-realm Editorial Collectives & curated multi-author Issues with atomic zero-dust splits |

### Verified Live `onyx-1` Proof Transactions

| Action | Realm | Block | Proof Highlights |
| :--- | :--- | :---: | :--- |
| `RegisterProfile("@clara")` | `v3/hub` | `1655610` | `ProfileRegistered` event |
| `CreatePublication("byline-quarterly")` | `v3/press` | `1655623` | `PublicationCreated` (15% editor cut) |
| `PublishPost` #1 (`1.5 GNOT`, cap 50) | `v3/hub` | `1655636` | SHA-256 `contentHash` + `chainHash` |
| `PublishPost` #2 (Free Open Edition) | `v3/hub` | `1655637` | SHA-256 `contentHash` + `chainHash` |
| `CollectPost` #1 (`1.5 GNOT`) | `v3/hub` | `1655639` | Mints transferable GRC721 Token #1 |
| `PostNote` #1 | `v3/hub` | `1655641` | Edition-gated reader marginalia |
| `CreatePerk` & `ClaimPerk` #1 | `v3/perks` | `1655642` / `1655644` | Cross-realm `hub.HasCollected` gate |
| `PublishIssue` & `CollectIssue` #1 (`1 GNOT`) | `v3/press` | `1655646` / `1655648` | Cross-realm multi-author atomic split |
| `RegisterProfile("@marcus")` & `PublishPost` #3 (`[[cite:1]]`) | `v3/hub` | `1655772` / `1655774` | 2nd live creator auto-citing Post #1 (`1.2 GNOT`) |
| `RegisterProfile("@elena")` & `PublishPostWithCitations` #4 | `v3/hub` | `1655775` / `1655777` | 3rd live creator citing `#1` & `#3` at prime `2,000,003 ugnot` (15% citation royalty) |
| **`CollectPost` #4 (Live 3-Wallet Citation Split)** | `v3/hub` | **`1655779`** | **Tx `IPLOBoQEByo4nl6+cowGhsEYwCFea3IwFspihYpiszg=`**: splits `2,000,003 ugnot` atomically -> `1,600,003` (`@elena`) + `250,000` (`@marcus` citation+ref) + `150,000` (`@clara` citation) = **0 ugnot dust, 0 custody** |
| **`TransferFrom` GRC721 Token #1 (`@clara` -> `@elena`)** | `v3/hub` | **`1655782`** | **Tx `g9dhRhlqY8OHnY/cuq1vrnOf+aKL9Q7DTHAJuoPk6gM=`**: live `EditionTransferred` event |

---

## How to Use Byline

### Prerequisites
- Install [Adena Wallet](https://adena.app) and switch to the **Onyx (`onyx-1`)** testnet with test GNOT from `https://faucet.gno.land`.
- All reading, searching, and provenance verification work immediately with **no wallet required**.

### 1. Reader & Collector Flow
1. **Browse & Search:** Open **Explore** to read live on-chain essays in Light or Archival Dark mode, filter by topic or `@creator`, and navigate long essays using the top Reading Progress Bar and automatic Table of Contents.
2. **Verify Provenance:** Scroll to the **Verified On-Chain** footer of any article to inspect its revision number, block height, Content SHA-256 hash, Revision Chain hash, and direct `gnoweb` verification link.
3. **Collect, Bookmark & Tip:**
   - Click **Save** to add essays to your personal **Reading List** inside **Collection**.
   - Click **Collect** to inspect the deterministic GRC721 SVG Edition card and mint it directly to your wallet (with live 3-step transaction progress).
   - Click **Share (5%)** to copy your personal `?ref=g1...` link and earn 5% on paid collects.
   - Click **Tip** on any article or Creator Hub (`/@handle`) to send direct GNOT tips to the writer's Supporter Wall.
4. **Collector Notes & Transfers:** Holding an edition unlocks **Collector Notes** below the essay and lets you transfer the GRC721 token to any Gno address from **Collection**.

### 2. Writer Flow
1. **Claim Your Creator Hub:** Sign in with Adena, open **Profile** from the wallet menu, register your `@handle`, display name, bio, and structured social links (`RegisterProfile` / `UpdateProfile`).
2. **Write & Auto-Save:** Open **Write** (`/studio`) for a distraction-free Markdown editor with live word count, estimated reading time, per-wallet multi-draft auto-save (`Drafts`), and one-click `Import .md` / `Export .md`.
3. **Publish with Splits & Citations:** Toggle **Preview**, then click **Publish** to set edition price, max supply, optional Co-Author split %, and **Cite Upstream Essays** (`PublishPostWithCitations`).
4. **Manage & Revise:** Open **My Articles** (`/stories`) to track collects and GNOT earned, or click **Edit** on any essay to push a verifiable hash-chained SHA-256 revision (`UpdatePost`).

### 3. Curator Flow (Issues & Collector Perks)
1. Open **Issues** (`/press`) to click **+ New Publication** (`CreatePublication`) with a custom curator revenue share.
2. Click **+ Publish Issue** (`PublishIssue`) to bundle multiple live essays into a collectible magazine issue with automatic atomic payouts to every featured writer and curator.
3. Click **+ Create Perk** (`CreatePerk`) to attach exclusive rewards verified cross-realm via `hub.HasCollected` and `hub.IsSupporter`.

---

## Architecture

```text
Pure Reusable Gno Packages (gno.land/p/.../byline/v3/*)
  ├── splits   (Zero-dust atomic basis-points payout engine)
  ├── mdproof  (Domain-separated SHA-256, revision hash-chain, [[cite:N]] parser, URL sanitizer)
  └── svgcard  (Swiss print SVG cards, GRC721 data URI, SVG citation royalty graph)
          │
          ▼
Composable Gno Realms (gno.land/r/.../byline/v3/*)
  ├── hub      (Creator Hub + GRC721 Editions + Citation Royalties + Collector Notes)
  ├── perks    (Cross-realm collector & supporter gates)
  └── press    (Cross-realm Editorial Collectives & multi-author curated Issues)
          │
          ▼
Client & Ecosystem Surfaces
  ├── web/           (React 19 + Vite + Tailwind CSS + Framer Motion + Adena Wallet dApp)
  ├── packages/sdk/  (@byline/sdk zero-dependency typed Gno RPC client)
  ├── packages/cli/  (@byline/cli publish Markdown + verify SHA-256 provenance)
  └── packages/mcp/  (@byline/mcp 7-tool Model Context Protocol server for AI agents)
```

---

## Running Locally & Verification Tests

### Run Web App Locally
```bash
cd web
npm install
npm run dev
```

### Automated Test Suites (100% Passing)
- **Gno Smart Contracts (`52/52` pure v3 tests PASS, including 1,000-case property-based zero-dust fuzz suite):**
  ```bash
  cd gno
  gno test -v ./...
  ```
- **Web Unit Tests + Live `onyx-1` ABCI RPC Check (`5/5` PASS):**
  ```bash
  cd web
  npm run test:unit
  ```
- **Full 2-Wallet Multi-POV & Multi-Viewport Playwright E2E Suite + Live Blockchain Sync Proof (`22/22` PASS):**
  *(Requires local dev server running on `http://127.0.0.1:5173`)*
  ```bash
  cd web
  npm run test:e2e
  ```
- **TypeScript/JS SDK & MCP Server (`6/6` live `onyx-1` tests PASS):**
  ```bash
  node --test packages/sdk/sdk.test.mjs
  node --test packages/mcp/mcp.test.mjs
  ```
- **CLI Quick Check:**
  ```bash
  node packages/cli/bin/byline.mjs stats
  node packages/cli/bin/byline.mjs posts
  node packages/cli/bin/byline.mjs verify 1
  ```

See [SECURITY.md](./SECURITY.md) for the full threat model and fund-safety invariants.

---

## Open-Source Credits & License

Built with open-source libraries including React, Vite, Tailwind CSS, Framer Motion, Lucide React, `@uiw/react-md-editor`, and `@gnolang/gno-js-client`.

Released under the [MIT License](./LICENSE).
