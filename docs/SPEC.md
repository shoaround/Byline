# Technical Specification (SPEC): Byline

## 1. Gno Modules
- `gno/gnowork.toml`: Workspace root linking local packages.
- `gno/p/byline/svgcard` (`module = "gno.land/p/byline/svgcard"`, `gno = "0.9"`):
  - `RenderEditionCard(opts EditionCardOptions) string`
  - `RenderProfileBadge(handle, displayName string, posts, editions, tips int, totalUgnot int64) string`
  - `FormatGNOT(ugnot int64) string`
  - `EscapeXML(s string) string`
  - `ShortAddr(addr string) string`
- `gno/r/byline/hub` (`module = "gno.land/r/byline/hub"`, `gno = "0.9"`):
  - **Write (Crossing):**
    - `RegisterProfile(cur realm, handle, displayName, bio, linksPacked string)`
    - `UpdateProfile(cur realm, displayName, bio, linksPacked string)`
    - `PublishPost(cur realm, slug, title, summary, body, tagsCSV string, priceUgnot, maxSupply int64, coAuthorStr string, coAuthorBps int64) uint64`
    - `TipCreator(cur realm, handle, message string) uint64`
    - `CollectPost(cur realm, postID uint64, referrerStr string) uint64`
  - **Read / Composable Getters:**
    - `ResolveHandle(handle string) address`
    - `ResolveAddress(addr address) string`
    - `GetStatsJSON() string`
    - `ListCreatorsJSON(offset, limit int) string`
    - `GetCreatorJSON(handle string) string`
    - `ListPostsJSON(offset, limit int) string`
    - `GetPostJSON(postID uint64) string`
    - `GetEditionSVG(tokenID uint64) string`
    - `GetCollectorEditionsJSON(addrStr string) string`
  - **gnoweb Routes (`Render(path string)`):**
    - `""`: Home feed
    - `"u/<handle>"`: Creator Hub
    - `"p/<postID>"`: Article reader
    - `"c/<tokenID>"`: Collectible Edition receipt & SVG

## 2. Revenue Split Math (`CollectPost`)
Given `paid = post.PriceUgnot` (in `ugnot`) and `sentAmt = OriginSend().AmountOf("ugnot") >= paid`:
1. If valid distinct `referrer` provided: `refAmt = (paid * 500) / 10000` (5%), `remaining = paid - refAmt`.
2. If `coAuthor` configured (`coAuthorBps` in `1..5000`): `coAmt = (remaining * coAuthorBps) / 10000`, `remaining -= coAmt`.
3. Primary `AuthorAddr` receives `remaining`.
4. Excess `sentAmt - paid` (if `> 0`) is refunded to `caller`.

## 3. Security & Input Limits
- Handle: `3..24` chars, `[a-z0-9_-]`, cannot start/end with `-` or `_`, reserved routes blocked.
- Links: max `8` links, URL must start with `https://`, `http://`, or `gno.land/`; spaces, quotes, and `<`/`>` rejected.
- Bio: max `280` chars; Tip message: max `200` chars; Article body: max `24000` chars.
- Coin-bearing functions reject non-EOA calls via `!cur.Previous().IsUserCall()`.

## 4. Network & Deployment Targets
- **Active Testnet:** Onyx (`chain-id: onyx-1`)
- **RPC:** `https://rpc.latest.testnets.gno.land:443`
- **gnoweb:** `https://testnets.gno.land`
- **Wallet:** Adena Wallet (`window.adena`)
