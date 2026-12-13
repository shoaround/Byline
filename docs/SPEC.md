# Technical Specification (SPEC): Byline v4

## 1. Gno Modules (9 Total)

- `gno/gnowork.toml`: Workspace root linking all v4 packages and realms.

### Pure Packages (`p/byline/v4/*`)
- `gno/p/byline/v4/avl`: Self-balancing `O(log N)` AVL tree with `PadUint64` 20-digit lexicographic keys, prefix range iteration, and `Remove` node deletion.
- `gno/p/byline/v4/splits`: Zero-dust integer basis-points payout engine (`Compute`, `BuildEditionSplits`, `BuildSecondarySaleSplits`, `BuildIssueSplits`, `BuildBountySplits`) with overflow guard and `MaxRecipients = 32`.
- `gno/p/byline/v4/mdproof`: Domain-separated SHA-256 article hashing, revision hash-chaining, `[[cite:N]]` parsing, and strict URL sanitization.
- `gno/p/byline/v4/svgcard`: Deterministic Swiss editorial SVG card renderer, `RenderProtocolGraphSVG` topology renderer, and strict GRC721 `data:application/json;base64` `TokenURI` encoder.

### Composable Realms (`r/byline/v4/*`)
- `gno/r/byline/v4/hub`:
  - **Write (Crossing):** `RegisterProfile`, `UpdateProfile`, `PublishPost`, `PublishPostWithCitations`, `PublishPostWithOptions`, `UpdatePost`, `SetPostCover`, `PinPost`, `CreateSeries`, `AddPostToSeries`, `ConfigureMembership`, `SubscribeCreator`, `SetMemberFreeCollect`, `SetCollectLimits`, `CloseCollecting`, `TipCreator`, `CollectPost`, `CollectPostFor`, `PostNote`, `PostNoteWithQuote`, `ReplyNote`, `PinNote`, `FollowCreator`, `UnfollowCreator`, `Approve`, `TransferFrom`, `BurnEdition`.
  - **Read / Composable Getters:** `ResolveHandle`, `ResolveAddress`, `GetStatsJSON`, `ListCreatorsJSON`, `GetCreatorJSON`, `GetCreatorTipsJSON`, `GetCreatorMembersJSON`, `GetFollowersJSON`, `ListPostsJSON`, `GetPostJSON`, `ListSeriesJSON`, `GetSeriesJSON`, `GetPostNotesJSON`, `GetEditionSVG`, `GetCollectorEditionsJSON`, `GetPostCollectorsJSON`, `VerifyEditionJSON`, `TokenURIOf`, `OwnerOf`, `GetApproved`, `HasCollected`, `IsSupporter`, `IsFollowing`, `IsActiveMember`, `GetFollowingHandlesJSON`, `GetWalletMintedCount`, `GetPostAuthor`, `GetPostSplitInfo`, `GetEditionPostID`, `GetEditionSerial`, `GetProtocolGraphSVG`.
  - **gnoweb Routes (`Render(path string)`):** `""` (Home feed), `"u/<handle>"` (Creator Hub), `"p/<postID>"` (Article reader), `"c/<tokenID>"` (Edition receipt & SVG), `"graph"` (Protocol Citation SVG).
- `gno/r/byline/v4/press`:
  - **Write (Crossing):** `CreatePublication`, `PublishIssue`, `CollectIssue`.
  - **Read:** `ListPublicationsJSON`, `ListIssuesJSON`, `GetPressStatsJSON`, `Render`.
- `gno/r/byline/v4/perks`:
  - **Write (Crossing):** `CreatePerk`, `ClaimPerk`.
  - **Read:** `ListPerksJSON`, `HasClaimed`, `Render`.
- `gno/r/byline/v4/market`:
  - **Write (Crossing):** `ListEdition`, `UpdateListingPrice`, `CancelListing`, `BuyEdition`, `MakeOffer`, `CancelOffer`, `AcceptOffer`, `MakePostOffer`, `CancelPostOffer`, `AcceptPostOffer`.
  - **Read:** `GetMarketAddress`, `GetListingsJSON`, `GetOffersJSON`, `GetPostOffersJSON`, `GetSaleHistoryJSON`, `GetMarketStatsJSON`, `Render`.
- `gno/r/byline/v4/bounties`:
  - **Write (Crossing):** `CreateBounty`, `SubmitArticle`, `AwardBounty`, `CancelBounty`.
  - **Read:** `GetBountiesJSON`, `GetBountyStatsJSON`, `Render`.

## 2. Revenue Split Math

1. **Primary Collect (`CollectPost`):**
   - Optional referrer receives 5% (`500 bps`) when distinct from buyer and author.
   - Optional co-author receives configured split (`1..5000 bps`).
   - Cited essays receive configured `citationBps` (`0..2000 bps`), distributed **75% to Hop-1** and **25% to Hop-2** across the transitive Citation DAG.
   - Primary author receives remainder plus any integer division dust (`sum == paid`).
2. **Secondary Market Sale (`BuyEdition`):**
   - Seller receives **90%** (`9000 bps`).
   - Remaining **10%** (`1000 bps`) flows perpetually to the original author and 2-hop upstream Citation DAG via `BuildSecondarySaleSplits`.
3. **Research Bounty Award (`AwardBounty`):**
   - Winning author receives base reward minus any cited upstream essay share (up to 20% distributed across 2 hops).

## 3. Security & Input Limits

- Handle: `3..24` chars, `[a-z0-9_-]`, cannot start/end with `-` or `_`, reserved routes blocked.
- Links: max `8` links, URL must start with `https://`, `http://`, or `gno.land/`; spaces, quotes, and `<`/`>` rejected.
- Bio: max `280` chars; Tip message: max `200` chars; Article body: max `24000` chars.
- Collect Limits: `MaxCollectBatch = 10` editions per `CollectPostFor` call; `maxPerWallet >= 0` enforced against lifetime per-wallet mint counts; `collectUntilUnix >= 0` enforced against `time.Now().Unix()`.
- Coin-bearing entrypoints enforce `cur.Previous().IsUserCall()`.

## 4. Environment Configuration

- `VITE_GNO_RPC`: Tendermint2 RPC endpoint
- `VITE_GNO_CHAIN_ID`: Target Gno chain ID
- `VITE_GNOWEB_BASE`: gnoweb explorer base URL
- `VITE_BYLINE_HUB_PATH`, `VITE_BYLINE_PRESS_PATH`, `VITE_BYLINE_PERKS_PATH`, `VITE_BYLINE_MARKET_PATH`, `VITE_BYLINE_BOUNTIES_PATH`: Deployed realm paths
- Wallet signing via Adena Wallet (`window.adena`)
