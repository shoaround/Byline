# Architecture Decision Records (ADR): Byline

## ADR-001: Split Composable Package (`p/byline/svgcard`) and Stateful Realm (`r/byline/hub`)
- **Status:** Accepted
- **Context:** Gno.land rewards composable architecture, and the Builder Retention Prize specifically requires at least one external project to import or use our work.
- **Decision:** Extract deterministic SVG card rendering, profile badge rendering, integer GNOT formatting, and XML escaping into a stateless pure package `gno.land/p/byline/svgcard`, imported by `gno.land/r/byline/hub`.
- **Consequences:** Any Gno realm can import `svgcard` without pulling in hub state, and `svgcard` can be independently unit tested and audited.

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

## ADR-005: Match Prism Frontend Tech Stack
- **Status:** Accepted
- **Context:** Consistency across our hackathon projects speeds up iteration and reuses proven tooling.
- **Decision:** Use React 19, Vite 6, TypeScript 5.7, Tailwind CSS v4 (`@tailwindcss/vite`), Framer Motion 12, GSAP, Lucide React, and `vite-plugin-pwa`.
- **Consequences:** Fast production builds (~4s), clean PWA support, and zero framework boilerplate.
