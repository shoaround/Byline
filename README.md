# Byline

**Permanent On-Chain Publishing, GRC721 Collectible Editions, 2-Hop Citation Royalty Graph, Secondary Market, and Escrowed Research Bounties on Gno.land.**

Byline combines distraction-free long-form Markdown publishing with deterministic Gno.land settlement. Creators claim an on-chain Creator Hub, publish essays with SHA-256 revision provenance, mint transferable **GRC721 deterministic SVG Editions** (`TokenURIOf` JSON + `BurnEdition` storage reclamation), trade on an on-chain secondary market with 10% perpetual royalties, commission research via escrowed bounties, and stream zero-dust **2-Hop Transitive Citation Royalties** across `O(log N)` AVL trees with 0% protocol fee.

- **Web App:** https://byline-ochre.vercel.app/
- **Documentation & Legal Hub:** https://byline-ochre.vercel.app/docs

## Product Preview

| Explore Catalog & Essays | Collect GRC721 SVG Edition | Editorial Collectives & Issues |
| :---: | :---: | :---: |
| ![Explore Catalog](./web/public/docs/explore.png) | ![Collect Edition](./web/public/docs/collect.png) | ![Editorial Collectives](./web/public/docs/issues.png) |

---

## Key Capabilities

- **Permanent Markdown Publishing (`r/byline/v4/hub`):** Long-form essays, co-author revenue splits (up to 50%), hash-chained SHA-256 revisions (`UpdatePost`), direct GNOT tips, Supporter Walls, and edition-gated Collector Notes.
- **GRC721 SVG Editions & Storage Reclamation:** Deterministic Swiss editorial SVG cards encoded as strict `data:application/json;base64` `TokenURIOf` payloads, full `TransferFrom` ownership transfers, and `BurnEdition` storage reclamation.
- **2-Hop Citation Royalty Graph (`/graph` & `hub:graph`):** Cited upstream essays automatically receive royalties (75% Hop-1, 25% Hop-2) across primary collects, secondary market sales, and bounty awards.
- **Secondary Edition Market (`r/byline/v4/market`):** Atomic 1-click `Approve` + `ListEdition`, `CancelListing`, and `BuyEdition` with enforced 90% seller / 10% perpetual creator and citation DAG royalties.
- **Editorial Collectives & Perks (`r/byline/v4/press`, `r/byline/v4/perks`):** Multi-author publications, bundled magazine issues with atomic splits, and cross-realm collector-gated rewards.
- **Escrowed Research Bounties (`r/byline/v4/bounties`):** On-chain GNOT research commissions (`CreateBounty`, `SubmitArticle`, `AwardBounty`) with anti-rugpull cancellation guards.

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
  ├── hub      (Creator Hubs, Markdown Publishing, GRC721 Editions, Citation DAG, Collector Notes)
  ├── perks    (Cross-realm collector & supporter gates)
  ├── press    (Cross-realm Editorial Collectives & multi-author curated Issues)
  ├── market   (Non-custodial Secondary GRC721 Market with 10% perpetual 2-hop royalties)
  └── bounties (Escrowed Research Bounties with atomic 2-hop Citation Royalty payouts)
          │
          ▼
Client & Ecosystem Surfaces
  ├── web/           (React 19 + Vite + Tailwind CSS + Framer Motion + Adena Wallet PWA)
  ├── packages/sdk/  (@byline/sdk zero-dependency typed ABCI qeval client)
  ├── packages/cli/  (@byline/cli inspect stats, posts, and verify SHA-256 provenance)
  └── packages/mcp/  (@byline/mcp 9-tool Model Context Protocol server for AI agents)
```

---

## Quickstart & Verification

### 1. Run Web App Locally
```bash
cd web
npm install
npm run dev
```

Configure target network and realm paths via environment variables (`web/.env.example`):
- `VITE_GNO_RPC`: Tendermint2 RPC endpoint
- `VITE_GNO_CHAIN_ID`: Target Gno chain ID
- `VITE_GNOWEB_BASE`: gnoweb explorer base URL
- `VITE_BYLINE_HUB_PATH`, `VITE_BYLINE_PRESS_PATH`, `VITE_BYLINE_PERKS_PATH`, `VITE_BYLINE_MARKET_PATH`, `VITE_BYLINE_BOUNTIES_PATH`: Deployed realm paths

### 2. Smart Contract Tests
```bash
cd gno
gno test -v ./p/byline/v4/... ./r/byline/v4/...
```

### 3. SDK, CLI & MCP Server
```bash
node packages/cli/bin/byline.mjs stats
node packages/cli/bin/byline.mjs posts
node packages/cli/bin/byline.mjs verify 1

node --test packages/sdk/sdk.test.mjs
node --test packages/mcp/mcp.test.mjs
```

### 4. Web Unit & E2E Tests
```bash
cd web
npm run test:unit
npm run build
```

---

## Documentation & Specifications

- **Interactive Documentation:** [https://byline-ochre.vercel.app/docs](https://byline-ochre.vercel.app/docs)
- **Technical Specification:** [docs/SPEC.md](./docs/SPEC.md)
- **Architecture Decision Records:** [docs/ADR.md](./docs/ADR.md)
- **Security Architecture & Threat Model:** [SECURITY.md](./SECURITY.md)

---

## License

Released under the [MIT License](./LICENSE).
