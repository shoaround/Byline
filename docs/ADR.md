# Architecture Decision Records (ADR): Byline

## ADR-001: Split Composable Pure Packages (`p/byline/v4/{avl,splits,mdproof,svgcard}`) and Stateful Realms (`r/byline/v4/{hub,perks,press,market,bounties}`)
- **Status:** Accepted
- **Context:** Gno.land rewards composable architecture where external realms can import deterministic libraries without pulling in mutable realm state.
- **Decision:** Extract self-balancing `O(log N)` storage (`p/byline/v4/avl`), zero-dust basis-points payouts (`p/byline/v4/splits`), domain-separated SHA-256 revision hashing & citation parsing (`p/byline/v4/mdproof`), and deterministic Swiss SVG card & protocol graph rendering (`p/byline/v4/svgcard`) into stateless pure packages imported by `hub`, `perks`, `press`, `market`, and `bounties`.
- **Consequences:** Any Gno realm can import Byline pure packages independently, and each module is independently unit tested and audited.

## ADR-002: Zero-Custody Atomic Payouts with `IsUserCall()` Guard
- **Status:** Accepted
- **Context:** In Gno v1.8, reading `OriginSend()` without verifying `cur.Previous().IsUserCall()` allows intermediate realms to spoof incoming coin envelopes and drain pre-existing realm balance.
- **Decision:** Enforce `cur.Previous().IsUserCall()` on value-moving entrypoints (`TipCreator`, `CollectPost`, `CollectIssue`, `BuyEdition`, `CreateBounty`), forward 100% of settled funds immediately via `banker.BankerTypeRealmSend`, and refund any excess `ugnot` to the caller atomically.
- **Consequences:** Core, press, and market realms hold zero idle user funds, eliminating withdrawal queue attack surfaces.

## ADR-003: Zero-Dependency Self-Balancing `p/byline/v4/avl` Storage
- **Status:** Accepted
- **Context:** Raw Go maps lack lexicographic range scans and cannot reclaim storage deposits on deletion, while cross-platform tooling benefits from zero external path resolution quirks.
- **Decision:** Implement `p/byline/v4/avl`, a self-balancing `O(log N)` AVL tree with 20-digit zero-padded sequence keys (`PadUint64`), prefix range iteration, and `Remove` deletion. Store all primary and secondary state across `hub`, `perks`, `press`, `market`, and `bounties` in `*avl.Tree`, enabling `BurnEdition` and `CancelListing` storage reclamation.
- **Consequences:** Deterministic `O(log N)` lookups and bounded range scans across all 5 realms with real storage deletion.

## ADR-004: Zero-Backend Frontend via Direct ABCI `vm/qeval` + Adena Wallet
- **Status:** Accepted
- **Context:** Running a centralized indexer or database adds hosting fragility and contradicts on-chain permanence.
- **Decision:** Expose clean JSON query functions (`GetStatsJSON`, `ListCreatorsJSON`, `GetCreatorJSON`, `ListPostsJSON`, `GetPostJSON`, `GetListingsJSON`, `GetBountiesJSON`, `GetEditionSVG`) directly from the realms, queried from the React 19 + Vite + Tailwind v4 PWA via Tendermint2 `abci_query` (`vm/qeval`), with Adena Wallet signing `/vm.m_call` transactions.
- **Consequences:** Fully static deployable frontend, instant `gnoweb` fallback, and zero centralized backend infrastructure.

## ADR-005: Static-First Frontend & Code-Split PWA Architecture
- **Status:** Accepted
- **Context:** An on-chain publishing reader should load quickly with zero server maintenance, crisp editorial typography, and offline-capable static hosting.
- **Decision:** Use React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion 12, Lucide React, code-split Studio views (`React.lazy`), and `vite-plugin-pwa`.
- **Consequences:** Fast production builds, lean initial bundle, clean PWA support, and zero backend maintenance.

## ADR-006: Non-Custodial Secondary Market & Escrowed Research Bounties
- **Status:** Accepted
- **Context:** Writers and collectors need liquid secondary trading with perpetual citation royalties, as well as trust-minimized research commissions.
- **Decision:** Isolate `r/byline/v4/market` (90% seller / 10% perpetual 2-hop creator+citation royalty via atomic `Approve` + `ListEdition` and `BuyEdition`) and `r/byline/v4/bounties` (escrowed GNOT commissions with anti-rugpull `CancelBounty` and 2-hop citation splits on `AwardBounty`) into dedicated composable realms.
- **Consequences:** Clean separation of concerns, zero custody on secondary trades, and enforceable creator royalties across both primary and secondary markets.
