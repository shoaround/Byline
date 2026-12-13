# Byline Security Architecture & Threat Model

This document defines the security invariants, attack-surface mitigations, and verification model for Byline v4 (`p/byline/v4/{avl,splits,mdproof,svgcard}` and `r/byline/v4/{hub,perks,press,market,bounties}`).

## 1. Fund Safety & Zero-Custody Invariants

| Invariant | Enforcement Mechanism | Target Module |
| :--- | :--- | :--- |
| **Zero Custody (Core & Market)** | `hub`, `press`, and `market` never retain user `ugnot` across transactions. Every incoming coin is distributed atomically or refunded to the caller in the same call frame. | `r/byline/v4/hub`, `press`, `market` |
| **Zero-Dust Conservation** | `splits.Compute` guarantees `sum(allocations[i].Amount) == total` for every positive integer amount. Remainder `ugnot` (at most `N - 1`) is credited deterministically to primary index 0. | `p/byline/v4/splits` |
| **Int64 Overflow Guard** | `splits.Compute` rejects any `total > math.MaxInt64 / 10000` before multiplying by basis points. | `p/byline/v4/splits` |
| **Direct User Call Guard** | Value-moving entrypoints (`TipCreator`, `CollectPost`, `CollectIssue`, `BuyEdition`, `CreateBounty`) enforce `cur.Previous().IsUserCall()` to prevent realm-relay spoofing of `OriginSend()`. | `hub`, `press`, `market`, `bounties` |
| **Atomic Excess Refund** | Surplus `ugnot` attached above `post.PriceUgnot`, `issue.PriceUgnot`, or `listing.PriceUgnot` is returned immediately to the caller. | `hub`, `press`, `market` |
| **Escrow Anti-Rugpull Guard** | `bounties.CancelBounty` blocks sponsor withdrawal whenever one or more submissions exist prior to the bounty deadline block height. | `r/byline/v4/bounties` |

## 2. Citation Graph & Economic Attack Mitigations

- **Structural Cycle Impossibility (DAG Guarantee):** Articles can only cite already-published `postID < currentPostID`. Because dependency edges strictly decrease by monotonic `postID`, circular citation loops are structurally impossible.
- **Self-Citation & Self-Referral Filtering:** `mdproof.MergeCitations` strips `selfPostID`, publishing excludes citations authored by the caller, and `splits.BuildEditionSplits` ignores self-referrals (`referrer == buyer || referrer == author`).
- **Secondary Market Perpetual Enforcement:** `market.BuyEdition` verifies live GRC721 ownership and realm approval before executing `hub.TransferFrom`, routing 90% to the seller and 10% across the original author and 2-hop Citation DAG via `splits.BuildSecondarySaleSplits`.
- **Bounded Fan-Out (Gas DoS Protection):** Articles are capped at `MaxCitationsPerArticle = 4`, publications at `MaxIssuePosts = 8`, and `splits.Compute` caps recipients at `MaxRecipients = 32`.

## 3. Content Provenance & XSS / SVG Injection Defense

- **Domain-Separated SHA-256:** `mdproof.HashArticle` prefixes `"byline:v4:article\n"` and length-prefixes every field (`author`, `title`, `summary`, `body`), preventing field-boundary collision attacks.
- **Tamper-Evident Revision Chain:** `UpdatePost` links `Revision[v].ChainHash = SHA256("byline:v4:rev:" + v + ":" + prevChainHash + ":" + contentHash)`. `VerifyEditionJSON(tokenID)` proves that an edition matches the exact revision hash minted at purchase time.
- **Strict URL Allowlist:** `mdproof.SanitizeURL` accepts only `https://`, `http://`, and `gno.land/`, blocking `javascript:`, `data:`, `vbscript:`, control characters, quotes, angle brackets, and CRLF injection.
- **SVG/XML Escaping:** Every user-controlled string injected into `svgcard.RenderEditionCard`, `RenderProtocolGraphSVG`, and `RenderProfileBadge` passes through `svgcard.EscapeXML`.

## 4. GRC721 Ownership & Storage Reclamation

- **Approval Clearing on Transfer & Burn:** `TransferFrom` and `BurnEdition` clear `tokenApprovals` before updating ownership or deleting edition state, preventing stale-approval replay attacks.
- **AVL Storage Reclamation:** `p/byline/v4/avl` supports deterministic node deletion so `BurnEdition` and `CancelListing` remove obsolete keys cleanly.
- **Cross-Realm Verification:** `perks`, `press`, `market`, and `bounties` query live state (`hub.HasCollected`, `hub.IsSupporter`, `hub.ResolveAddress`, `hub.GetPostAuthor`, `hub.GetPostSplitInfo`) directly from `hub`.
