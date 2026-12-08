# Architecture Decision Records (ADR): Byline

## ADR-001: Split Composable Pure Packages (`p/byline/v3/{splits,mdproof,svgcard}`) and Stateful Realms (`r/byline/v3/{hub,perks,press}`)
- **Status:** Accepted
- **Context:** Gno.land rewards composable architecture where external realms can import deterministic libraries without pulling in mutable realm state.
- **Decision:** Extract zero-dust basis-points payouts (`p/byline/v3/splits`), domain-separated SHA-256 revision hashing & citation parsing (`p/byline/v3/mdproof`), and deterministic Swiss SVG card rendering (`p/byline/v3/svgcard`) into stateless pure packages imported by `r/byline/v3/hub`, `r/byline/v3/perks`, and `r/byline/v3/press`.
- **Consequences:** Any Gno realm can import Byline pure packages independently, and each module is independently unit tested and audited.

## ADR-002: Zero-Custody Atomic Payouts with `IsUserCall()` Guard
- **Status:** Accepted
- **Context:** In Gno v1.8, reading `unsafe.OriginSend()` without verifying `cur.Previous().IsUserCall()` allows intermediate realms to spoof incoming coin envelopes and drain pre-existing realm balance.
- **Decision:** Enforce `cur.Previous().IsUserCall()` on `TipCreator` and paid `CollectPost`, forward 100% of funds immediately via `banker.BankerTypeRealmSend`, and refund any excess `ugnot` to the caller atomically.
- **Consequences:** Realm holds zero idle user funds; eliminates withdrawal queue attack surface.

## ADR-003: Deterministic Map + Ordered Slice State (Zero External Dependency Friction)
- **Status:** Accepted
- **Context:** Gno v1.8 `gno test` on Windows hits a backslash path issue when resolving remote `gno.land/p/nt/*` imports outside a local `gnowork.toml`.
- **Decision:** Store entity lookups in Go maps (`profilesByHandle`, `postsByID`, `editionsByID`) paired with explicit insertion-ordered slices (`creatorOrder`, `postOrder`) for deterministic iteration and pagination.
- **Consequences:** O(1) lookups, lower gas cost than tree rebalancing, deterministic iteration order, and `gno test ./p/byline/svgcard ./r/byline/hub` passes out-of-the-box on Windows, macOS, and Linux.

## ADR-004: Zero-Backend Frontend via Direct ABCI `vm/qeval` + Adena Wallet
- **Status:** Accepted
- **Context:** Running a centralized indexer or database adds hosting fragility and contradicts on-chain permanence.
- **Decision:** Expose clean JSON query functions (`GetStatsJSON`, `ListCreatorsJSON`, `GetCreatorJSON`, `ListPostsJSON`, `GetPostJSON`, `GetEditionSVG`) directly from the realm, queried from the React 19 + Vite + Tailwind v4 PWA via Tendermint2 `abci_query` (`vm/qeval`), with Adena Wallet signing `/vm.m_call` transactions.
- **Consequences:** Fully static deployable frontend, instant `gnoweb` fallback, and graceful preview mode before/between testnet resets.

## ADR-005: Static-First Frontend & Zero-Backend PWA Architecture
- **Status:** Accepted
- **Context:** An on-chain publishing reader should load quickly with zero server maintenance, crisp editorial typography, and full offline-capable static hosting.
- **Decision:** Use React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion 12, Lucide React, code-split Studio views (`React.lazy`), and `vite-plugin-pwa`.
- **Consequences:** Fast production builds (~4s), lean `152 kB` gzip initial bundle, clean PWA support, and zero backend infrastructure.
