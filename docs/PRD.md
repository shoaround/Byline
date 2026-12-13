# Product Requirements Document (PRD): Byline

## 1. Overview
**Byline** is a permanent, non-custodial on-chain publishing protocol built on **Gno.land**. Creators claim an on-chain Creator Hub, publish long-form Markdown essays with hash-chained SHA-256 provenance, mint transferable **GRC721 deterministic SVG Editions**, enforce per-wallet collect limits and timed collect windows, stream zero-dust **2-Hop Citation Royalties**, trade on a perpetual-royalty secondary market, curate multi-author magazine issues, and fulfill escrowed research bounties.

- **Surfaces:** Pure Gno Packages (`p/byline/v4/{avl,splits,mdproof,svgcard}`) + Composable Realms (`r/byline/v4/{hub,perks,press,market,bounties}`) + Static-First PWA (`web/`, React 19 + Vite + Tailwind v4 + Adena Wallet) + SDK / CLI / 9-Tool MCP Server (`packages/`)
- **Design Philosophy:** Quiet, high-craft editorial typography with 0% protocol fee, zero centralized custody, and zero clutter.

## 2. Problem Statement
Independent writers, researchers, and technical teams lack a permanent publishing medium where essays, citations, reader support, and collector editions settle natively on-chain without platform take-rates or centralized servers. Existing tools either lack long-form Markdown craft, lack anti-bot collect controls, or fail to reward foundational upstream research when derivative essays are collected or resold.

## 3. Target Users
1. **Researchers & Essayists:** Publishing permanent Markdown essays with verifiable SHA-256 revision histories, co-author revenue splits, per-wallet collect limits, and 2-hop upstream citation royalties.
2. **Readers & Collectors:** Following favorite creators, reading distraction-free essays, highlighting quotes to cite in new work, collecting or gifting numbered GRC721 SVG editions, and leaving edition-gated margin notes.
3. **Editorial Collectives & Research Sponsors:** Bundling multi-author issues with automatic revenue splits, gating collector perks cross-realm, and funding escrowed research bounties.

## 4. Core Product Features
### 4.1 Creator Hub & On-Chain Social Graph (`r/byline/v4/hub`)
- Claim a unique lowercase `@handle` (3 to 24 chars), display name, bio (max 280 chars), and up to 8 validated links (`https://`, `http://`, or `gno.land/`).
- **Creator Follow / Subscribe & Memberships:** Readers follow/unfollow creators on-chain (`FollowCreator`, `UnfollowCreator`) and subscribe to timed Creator Memberships / Season Passes (`ConfigureMembership`, `SubscribeCreator`, `IsActiveMember`) with zero custody, unlocking member badges, Collector Notes access, and optional free member collects (`SetMemberFreeCollect`).
- **Creator Hub Curation & Discovery:** Creator Hubs support Articles, Series, Collected Editions, Co-Authored essays, Supporters/Patron Leaderboards, pinned featured essays (`PinPost`), and Follower lists (`GetFollowersJSON`), plus client-side handle muting and global `Ctrl+K`/`Cmd+K` Command Palette.
- **Direct Tip Jar & Supporter Wall:** 100% direct zero-custody GNOT tips with permanent supporter messages.

### 4.2 Collectible Markdown Publishing, Collect Limits & Revisions
- Publish Markdown essays with slug, title, summary, tags (up to 4), edition price (`0` = free, `>0` = paid), max supply (`0` = open, `>0` = limited), **per-wallet collect limit (`maxPerWallet`)**, **timed collect window (`collectUntilUnix`)**, author **early close (`CloseCollecting`)**, co-author split (up to 50%), and upstream citations (up to 20%).
- **Gift & Multi-Copy Collect (`CollectPostFor`):** Collect up to `MaxCollectBatch = 10` editions in one atomic transaction or gift directly to a creator `@handle` or `g1...` address, while strictly enforcing `maxPerWallet` against lifetime per-wallet mints.
- **Revision History Diff Viewer:** Every `UpdatePost` records title, summary, and hash-chained SHA-256 snapshots inspectable as a version diff inside the article reader.
- **Highlight-to-Quote, Margin Notes & Personal Highlights:** Highlighting any passage in an essay surfaces `Copy Quote`, `Cite in Essay`, `Add Margin Note` (`PostNoteWithQuote`), and `Save Highlight` (persisted locally with Markdown export).
- **Focus Mode, Keyboard Shortcuts & In-Article Perks:** Readers can toggle distraction-free Focus Mode (`F`), bookmark (`B`), navigate (`J`/`K`), claim article-linked perks directly inside the reader, generate `1200x630` PNG Share Cards, or export clean HTML/Print PDF.
- **Multi-Part Series & Chapter Navigation:** Creators group essays into ordered on-chain Series (`CreateSeries`, `AddPostToSeries`), unlocking a Series progress banner (`Part X of Y`) and Previous/Next chapter controls in the reader.
- **Custom Cover Images & Reader Typography:** Authors can attach a verified `https://` cover image URL (`SetPostCover`) with deterministic SVG fallback, while readers customize font size (`S / M / L`), typeface (`Serif / Sans`), and column width (`Standard / Wide`) persisted locally.
- **Threaded Collector Notes & Author Pin:** Edition holders and authors can post direct replies to existing margin notes (`ReplyNote`), and authors can pin one featured note (`PinNote`) to the top of the discussion.
- **Explore Discovery & Activity Feed:** Explore supports dynamic topic tag chips (`All` + active tags), sort modes (`Latest`, `Most Collected`, `Most Cited`, `Free Collect`), Creator Hub sorting, and a header Activity Bell tracking recent collects, notes, offers, and citations for the signed-in wallet.
- **Writer Analytics & Collector Roster:** `My Articles` provides earnings breakdowns (Primary Sales, Tips, Citation Royalties, Followers), Series assignment, Cover URL updates, and per-article Collector Rosters with one-click CSV export.

### 4.3 Secondary Market, Collectives, Perks & Research Bounties
- **Secondary Market (`r/byline/v4/market`):** Atomic `Approve` + `ListEdition`, inline `UpdateListingPrice`, `CancelListing`, `BuyEdition`, edition-specific escrowed offers (`MakeOffer`, `CancelOffer`, `AcceptOffer`), article-wide floor offers (`MakePostOffer`, `CancelPostOffer`, `AcceptPostOffer`), and on-chain trade history (`GetSaleHistoryJSON`) with enforced 90% seller / 10% perpetual creator and 2-hop Citation DAG royalties.
- **Editorial Collectives & Perks (`r/byline/v4/press`, `r/byline/v4/perks`):** Multi-author magazine issues and cross-realm collector rewards.
- **Escrowed Research Bounties (`r/byline/v4/bounties`):** Escrowed GNOT commissions with anti-rugpull cancellation protection and automatic 2-hop citation splits on award.
