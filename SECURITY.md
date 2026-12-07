# Byline v3 Security Architecture & Threat Model

This document records the security invariants, attack-surface mitigations, and verification suite for the Byline v3 Gno.land protocol (`p/byline/v3/{splits,mdproof,svgcard}` and `r/byline/v3/{hub,perks,press}`).

## 1. Fund Safety & Zero-Custody Invariants

| Invariant | Enforcement Mechanism | Verified By |
| :--- | :--- | :--- |
| **Zero Custody** | Neither `r/byline/v3/hub` nor `r/byline/v3/press` ever retains user `ugnot` after a transaction finishes. Every incoming coin is either distributed atomically or refunded to the caller in the same call frame. | `TestPublishAutoDetectsCitationsAndPaysRoyaltiesZeroDust`, `TestCrossRealmPublicationAndAtomicIssueSplit` |
| **Zero-Dust Conservation** | `p/byline/v3/splits.Compute` guarantees `sum(allocations[i].Amount) == total` for every positive integer amount (including prime `ugnot` values). Any integer-division remainder (at most `N - 1` `ugnot`) is credited to index 0 (primary author). | `TestComputeExactConservationPrimes` |
| **Int64 Overflow Guard** | `splits.Compute` rejects any `total > math.MaxInt64 / 10000` before multiplying by basis points. | `TestComputeRejectsInvalidInputs` |
| **Direct User Call Guard** | All value-moving entrypoints (`TipCreator`, `CollectPost`, `CollectIssue`) require `cur.Previous().IsUserCall()` to prevent untrusted realm-relay spoofing of `unsafe.OriginSend()`. | `hub.gno`, `press.gno` |
| **Atomic Excess Refund** | If a buyer attaches more `ugnot` than `post.PriceUgnot` or `issue.PriceUgnot` (or attaches coins to a free edition), the exact surplus is returned to `caller` immediately. | `TestPublishAutoDetectsCitationsAndPaysRoyaltiesZeroDust`, `TestCrossRealmPublicationAndAtomicIssueSplit` |

## 2. Citation Graph & Economic Attack Mitigations

- **Structural Cycle Impossibility (DAG Guarantee):** Articles can only cite already-published `postID < currentPostID`. Because the dependency edge strictly decreases by monotonic `postID`, circular citation loops are structurally impossible without expensive runtime cycle traversal.
- **Self-Citation & Self-Referral Filtering:** `mdproof.MergeCitations` strips `selfPostID`, `publishPostInternal` excludes citations authored by the caller, and `splits.BuildEditionSplits` ignores self-referrals (`referrer == buyer || referrer == author`).
- **Bounded Fan-Out (Gas DoS Protection):** Articles are capped at `MaxCitationsPerArticle = 4`, publications are capped at `MaxIssuePosts = 8`, and `splits.Compute` caps recipients at `MaxRecipients = 32`.

## 3. Content Provenance & XSS / SVG Injection Defense

- **Domain-Separated SHA-256:** `mdproof.HashArticle` prefixes `"byline:v3:article\n"` and length-prefixes every field (`author`, `title`, `summary`, `body`), preventing field-boundary collision attacks.
- **Tamper-Evident Revision Chain:** Every `UpdatePost` links `Revision[v].ChainHash = SHA256("byline:v3:rev:" + v + ":" + prevChainHash + ":" + contentHash)`. `VerifyEditionJSON(tokenID)` proves that a collector's GRC721 edition matches the exact revision hash and chain hash minted at purchase time.
- **Strict URL Allowlist:** `mdproof.SanitizeURL` accepts only `https://`, `http://`, and `gno.land/`, blocking `javascript:`, `data:`, `vbscript:`, control characters, quotes, angle brackets, and CRLF injection.
- **SVG/XML Escaping:** Every user-controlled string injected into `svgcard.RenderEditionCard`, `RenderCitationGraphSVG`, and `RenderProfileBadge` passes through `svgcard.EscapeXML`.

## 4. GRC721 Ownership & Access Control

- **Approval Clearing on Transfer:** `TransferFrom` deletes `tokenApprovals[tokenID]` before reassigning `ed.Collector`, preventing stale-approval replay attacks.
- **Cross-Realm Verification:** `r/byline/v3/perks` and `r/byline/v3/press` query live ownership (`hub.HasCollected`, `hub.IsSupporter`, `hub.ResolveAddress`, `hub.GetPostAuthor`) directly from `hub` state rather than caching stale copies.
