# Byline

![Byline Banner](./docs/byline-banner.png)

**Permanent On-Chain Publishing, GRC721 Collectible Editions, 2-Hop Citation Royalty Graph, Creator Memberships, Secondary Market, and Escrowed Research Bounties on Gno.land.**

Byline combines distraction-free long-form Markdown publishing with deterministic Gno.land settlement. Creators claim an on-chain Creator Hub, publish essays with SHA-256 revision provenance, mint transferable **GRC721 deterministic SVG Editions** (`TokenURIOf` JSON + `BurnEdition` storage reclamation), configure Patron Passes and collect limits, trade on a non-custodial secondary market with 10% perpetual royalties, commission research via escrowed bounties, and stream zero-dust **2-Hop Transitive Citation Royalties** across `O(log N)` AVL trees with 0% protocol fee.

- **Mainnet Deployment (`gnoland-1`, 9/9 GPAS Passed):** [`https://gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub`](https://gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub) (`gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub`, Block `#2326934`)
- **Testnet Deployment (`onyx-1`, 9/9 GPAS Passed):** [`https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub`](https://onyx.testnets.gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub)
- **Web App (Mainnet `gnoland-1`):** https://byline-ochre.vercel.app/
- **Documentation & Legal Hub:** https://byline-ochre.vercel.app/docs

## Product Preview

| Explore Catalog & Discovery | Reader, Series & Provenance | Secondary Edition Market | Creator Hub & Patron Pass |
| :---: | :---: | :---: | :---: |
| ![Explore Catalog](./web/public/docs/explore.png) | ![Article Reader](./web/public/docs/reader.png) | ![Secondary Market](./web/public/docs/market.png) | ![Creator Hub](./web/public/docs/creator.png) |

---

## Key Capabilities

- **Permanent Markdown Publishing (`r/byline/v4/hub`):** Long-form essays, co-author revenue splits (up to 50%), hash-chained SHA-256 revisions (`UpdatePost` with inline `v1 -> v2` diff viewer), direct GNOT tips, Supporter Walls, and quote-anchored Collector Notes (`PostNoteWithQuote`, `ReplyNote`, `PinNote`).
- **Collect Limits, Batch & Gift Minting:** Per-wallet mint caps (`maxPerWallet`), time-boxed collect windows (`collectUntilUnix`), manual `CloseCollecting`, and atomic `CollectPostFor` batch/gift minting up to 10 editions.
- **Creator Memberships & Multi-Part Series:** On-chain `Patron Pass` subscriptions (`ConfigureMembership`, `SubscribeCreator`, `IsActiveMember`), member-free edition collects, `PinPost`, `FollowCreator`, and ordered multi-part Series with 1-click `Collect Series`.
- **GRC721 SVG Editions & Storage Reclamation:** Deterministic Swiss editorial SVG cards encoded as strict `data:application/json;base64` `TokenURIOf` payloads, full `TransferFrom` ownership transfers, `1200x630` risograph Share Card PNG export, and `BurnEdition` storage reclamation.
- **2-Hop Citation Royalty Graph (In-Article DAG):** Cited upstream essays automatically receive royalties (75% Hop-1, 25% Hop-2) across primary collects, secondary market sales, and bounty awards.
- **Secondary Edition Market (`r/byline/v4/market`):** Atomic `Approve` + `ListEdition`, `UpdateListingPrice`, `CancelListing`, `BuyEdition`, edition-specific escrowed `MakeOffer`/`AcceptOffer`, article-wide `MakePostOffer`/`AcceptPostOffer` floor bids, live Floor Prices, and on-chain `SaleRecord` trade history with enforced 90% seller / 10% perpetual royalties.
- **Editorial Collectives & Perks (`r/byline/v4/press`, `r/byline/v4/perks`):** Multi-author publications, bundled magazine issues with atomic splits, and cross-realm collector-gated rewards.
- **Escrowed Research Bounties (`r/byline/v4/bounties`):** On-chain GNOT research commissions (`CreateBounty`, `SubmitArticle`, `AwardBounty`) with anti-rugpull cancellation guards.
- **Reader Ergonomics & Developer Tooling:** Global `Ctrl+K` Command Palette, reader typography controls, Focus Mode (`F`), resume reading position, RSS 2.0 export (`byline rss`), YAML frontmatter publishing (`byline publish`), and a 12-tool `@byline/mcp` server.

---

## Protocol Architecture

```text
Pure Reusable Gno Packages (p/byline/v4/*)
  ├── avl      (Self-balancing O(log N) AVL tree with prefix scans & deletion)
  ├── splits   (Zero-dust integer basis-points engine: primary, 2-hop, 90/10 market, issues)
  ├── mdproof  (Domain-separated SHA-256, revision hash-chain, [[cite:N]] parser, URL sanitizer)
  └── svgcard  (Swiss print SVG cards, SVG protocol graph, GRC721 base64 JSON TokenURI)
          │
          ▼
Composable Gno Realms (r/byline/v4/*)
  ├── hub      (Creator Hubs, Publishing, Collect Limits, Series, Memberships, GRC721, Citation DAG)
  ├── perks    (Cross-realm collector & supporter gates)
  ├── press    (Cross-realm Editorial Collectives & multi-author curated Issues)
  ├── market   (Non-custodial Secondary GRC721 Market with Offers, Floor Offers & Sale History)
  └── bounties (Escrowed Research Bounties with atomic 2-hop Citation Royalty payouts)
          │
          ▼
Client & Ecosystem Surfaces
  ├── web/           (React 19 + Vite + Tailwind CSS + Framer Motion + Adena Wallet PWA)
  ├── packages/sdk/  (@byline/sdk zero-dependency typed ABCI qeval client & RSS builder)
  ├── packages/cli/  (@byline/cli stats, posts, rss, verify, and YAML frontmatter publish)
  └── packages/mcp/  (@byline/mcp 12-tool Model Context Protocol server for AI agents)
```

---

## Quickstart & Verification

### 1. Run Web App Locally
```bash
cd web
npm install
npm run dev
```

Configure target network and realm path via environment variables (`web/.env.example`):
- `VITE_GNO_RPC`: Tendermint2 RPC endpoint (e.g. `https://rpc.gno.land`)
- `VITE_GNO_CHAIN_ID`: Target Gno chain ID (`gnoland-1`)
- `VITE_GNOWEB_URL`: gnoweb explorer base URL (`https://gno.land`)
- `VITE_REALM_PATH`: Deployed hub realm path (`gno.land/r/.../byline/v4/hub`)

### 2. Smart Contract Tests & Lint (15/15 PASS)
```bash
cd gno
gno test -v ./p/byline/v4/... ./r/byline/v4/...
gno lint ./p/byline/v4/... ./r/byline/v4/...
```

### 3. SDK, CLI & MCP Server (2/2 MCP PASS)
```bash
node packages/cli/bin/byline.mjs stats
node packages/cli/bin/byline.mjs posts
node packages/cli/bin/byline.mjs rss clara
node packages/cli/bin/byline.mjs verify 1

node --test packages/sdk/sdk.test.mjs
node --test packages/mcp/mcp.test.mjs
```

### 4. Web Build & Playwright E2E (29/29 PASS)
```bash
cd web
npm run build
node e2e/byline.e2e.mjs
```

---

## Documentation & Specifications

- **Interactive Documentation:** [https://byline-ochre.vercel.app/docs](https://byline-ochre.vercel.app/docs)
- **Technical Specification:** [docs/SPEC.md](./docs/SPEC.md)
- **Architecture Decision Records:** [docs/ADR.md](./docs/ADR.md)
- **Demo Video & Script:** [docs/byline-demo-v4.mp4](./docs/byline-demo-v4.mp4) | [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)
- **Security Architecture & Threat Model:** [SECURITY.md](./SECURITY.md)

---

## License

Released under the [MIT License](./LICENSE).
