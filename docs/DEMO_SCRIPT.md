# Byline Complete All-Features Demo Plan & Voiceover Script (5:26 · 1080p 30fps)

Synced directly to `docs/byline-demo-full.mp4` (**1920x1080, 30fps, H.264 MP4, 5:26**), recorded live via Playwright against real `onyx-1` testnet data with visible macOS-style vector cursor (`28px`), terracotta click ripples, cubic ease-in-out cursor glides, and calm 2s to 3s holds on every screen.

Coverage: **100% of Byline features** (all 13 on-chain write actions across `hub`, `press`, and `perks`, plus every Medium/Mirror editorial feature).

---

## Shot-by-Shot Storyboard & English Voiceover Script

### Scene 1 [0:00 - 0:27] Landing, Theme Toggle, Explore & Live Search (`/` -> `/explore`)
- **Features Shown:** Live `onyx-1` Landing, Dark/Light Theme Toggle, Explore Feed, Instant `@creator` & Keyword Search.
- **Playwright Actions:**
  - Load `/` in Archival Dark, hold 2.5s on hero.
  - Toggle Light mode briefly (1.5s) and back to Archival Dark so judges see both themes.
  - Smooth scroll over live essays from `onyx-1`, click **Explore**, type `@marcus` in Search to show instant creator filtering, hold 1.5s, then clear search.
- **Voiceover (~44 words):**
  > "Meet Byline: permanent, collectible publishing built natively on Gno.land. Think Medium meets Mirror, where every essay, creator hub, and edition card lives directly on-chain with zero centralized servers. Browse live essays in light or archival dark mode, and search instantly by topic or creator handle."

---

### Scene 2 [0:27 - 1:18] Reader POV: Long-Form Reading, Provenance & Collecting an Edition (`/@clara/...`)
- **Features Shown:** Reading Progress Bar, Auto Table of Contents, Citation Royalties Tree, Verified On-Chain Footer (`gnoweb` + SHA-256 copy), Bookmark (`Save`), Share (`5%` Referral), Collect Edition Modal + 3D SVG Tilt, 3-Step Tx Progress Modal + 3-Wave Confetti.
- **Playwright Actions:**
  - Open live essay (`/@clara/...`).
  - Smooth scroll down highlighting the top **Reading Progress Bar**, **Auto Table of Contents**, **Citation Royalties** upstream tree, and **Verified On-Chain** footer (Revision vN, Block Height, Content SHA-256 copy, `Verify on gnoweb`).
  - Click **Save** (Bookmark) and **Share (5%)** (referral link copy).
  - Click **Collect** on the floating dock -> slowly tilt the deterministic **GRC721 SVG Edition Card** -> click **Collect** -> show **3-step Tx Progress Modal** -> **Confetti Celebration (`Edition Collected!`)** -> click **View Collection**.
- **Voiceover (~68 words):**
  > "Readers enjoy distraction-free long-form essays with a live reading progress bar, auto-generated table of contents, upstream citation royalties, and a Mirror-style Verified On-Chain provenance footer with SHA-256 hashes and gnoweb verification. Save any essay to your Reading List, copy a personal 5% referral link, or collect an edition minted as a deterministic GRC721 SVG card on Gno.land with real-time transaction progress and direct zero-custody payouts."

---

### Scene 3 [1:18 - 1:24] Collector POV: Collection & Reading List (`/collection`)
- **Features Shown:** Owned GRC721 SVG Cards, Transfer Edition (`TransferFrom`), Saved Reading List Tab.
- **Playwright Actions:**
  - On `/collection`, hold 2s on owned SVG Edition cards.
  - Click **Transfer / Send** on an edition, enter recipient Gno address (`g1...`), submit -> Tx Progress Modal + Confetti (`Edition Sent!`) -> click **Done**.
  - Click **Reading List (1)** tab to show the bookmarked essay ready to read anytime.
- **Voiceover (~46 words):**
  > "Your Collection displays every deterministic SVG edition you own on-chain. Because each edition is a standard GRC721 token, you can transfer it directly to any Gno wallet in one click. Right beside it, your Reading List keeps every bookmarked essay organized for later."

---

### Scene 4 [1:24 - 2:15] Supporter POV: Creator Hub, Direct Tipping & Collector Notes (`/@marcus` -> `/@clara/...`)
- **Features Shown:** Public Creator Hub (`/@handle` + Bio + Links + Supporter Wall), Direct Tipping (`TipCreator` with decimal GNOT), Collector Notes Gating (`Collect to Unlock` for non-holders), Posting Permanent Margin Notes (`PostNote`).
- **Playwright Actions:**
  - Open `/@marcus` Creator Hub, show bio, links, and `Supporter Wall`.
  - Click **Tip Creator**, enter `0.1` GNOT + thank-you note, send -> Tx Progress Modal + Confetti (`You tipped 0.1 GNOT!`).
  - Open `@marcus`'s essay and scroll to **Collector Notes** showing the locked `Collect to Unlock` state for non-holders.
  - Open `@clara`'s essay, type a margin note, click **Post Note** -> Confetti (`Note Published!`).
- **Voiceover (~56 words):**
  > "Every writer gets an on-chain Creator Hub with their bio, links, articles, and live Supporter Wall. Readers can send direct GNOT tips of any amount with a personal note. Below each essay, Collector Notes are gated on-chain so only verified edition holders and the author can leave permanent marginalia."

---

### Scene 5 [2:15 - 3:03] Writer POV: Medium-Style Markdown Studio, Multi-Drafts, Import/Export & Citations (`/studio`)
- **Features Shown:** `80vw` Medium-Style Markdown Editor, `Import .md`, `Export .md`, Live Word Count & Reading Time, Per-Wallet `Drafts (N)` Auto-Save Dropdown, Live Prose `Preview`, Publish Story Modal (Live SVG Preview, Price, Max Supply, Co-Author Split %, Cite Upstream Essays + Citation Royalty %).
- **Playwright Actions:**
  - Click **Write** in navbar -> `80vw` distraction-free canvas.
  - Trigger **Import `.md`** (or type title, subtitle, Markdown body smoothly) -> show **Live Word Count & Reading Time** (`words · min read`), open **`Drafts (N)`** dropdown to show per-wallet auto-save + **`Export .md`** button.
  - Click **Preview** to show rendered editorial typography, hold 2s, switch back and click **Publish**.
  - Inside `Publish Story` modal: show live SVG card preview, set Price, Max Supply, **Co-Author Split % + Address**, and pick an upstream essay under **Cite Upstream Essays (Royalty Split)**.
  - Click **Publish & Mint Edition** -> Tx Progress Modal + Confetti (`Story Published!`) -> click **View My Articles**.
- **Voiceover (~82 words):**
  > "For writers, Byline offers an eighty-percent-width, distraction-free Markdown studio with live word count, reading time, per-wallet multi-draft auto-save, and one-click Markdown import and export. Switch to Preview to inspect your typography, then click Publish to configure edition price, supply cap, co-author revenue splits, and upstream citation royalties. Whenever you cite another essay on Byline, every paid collect automatically splits royalties upstream using zero-dust integer math."

---

### Scene 6 [3:03 - 3:49] Writer POV: My Articles, Hash-Chained Revisions & Creator Profile (`/stories` -> Profile)
- **Features Shown:** Dedicated `My Articles` Dashboard (collect counts & GNOT earned), On-Chain Revisions (`UpdatePost` v1 -> v2), Wallet Dropdown -> Profile Editor (locked `@handle` + Structured Social Links Dropdown Presets + `UpdateProfile`).
- **Playwright Actions:**
  - On `/stories`, hold 2s showing published essays and earnings.
  - Click **Edit** on an article -> show `Editing #... (v1 -> v2)` revision mode -> click **Save Revision** -> Confetti (`Revision v2 Saved!`).
  - Open Wallet Dropdown -> click **Profile** -> show locked `@handle`, select `GitHub` from **Social Links** dropdown preset, click `+ Add`, fill URL, click **Save Profile** -> Confetti (`Profile Updated!`).
- **Voiceover (~52 words):**
  > "In My Articles, writers track collections and earnings across every story, and can push verifiable hash-chained SHA-256 revisions anytime without breaking edition ownership. From the wallet menu, open your Profile to manage your bio and structured social links directly on-chain."

---

### Scene 7 [3:49 - 5:21] Composable Realms: Publications, Curated Issues & Collector Perks (`/press`)
- **Features Shown:** `CreatePublication`, `PublishIssue` (multi-select essay bundle), `CollectIssue` (multi-author + curator split), `CreatePerk`, `ClaimPerk` (cross-realm ownership verification).
- **Playwright Actions:**
  - Click **Issues** in navbar.
  - Click **+ New Publication** -> fill title, slug, curator cut % -> submit -> Confetti (`Publication Launched!`).
  - Click **+ Publish Issue** -> select publication, check multiple live on-chain essays, set GNOT price -> submit -> Confetti (`Issue Published!`).
  - Click **+ Create Perk** -> select unlocking essay, fill title & description -> submit -> Confetti (`Perk Created!`).
  - Click **Collect Issue** -> Confetti (`Issue Collected!`), then scroll to **Collector Perks** and click **Claim Perk** -> Confetti (`Perk Claimed!`).
- **Voiceover (~68 words):**
  > "Beyond solo writing, Byline composes three live Gno realms: hub, press, and perks. Curators launch publications, bundle multi-author essays into collectible magazine issues with automatic writer and curator revenue splits, and create exclusive collector perks. When a reader claims a perk, the perks realm verifies edition ownership or supporter status cross-realm directly against the hub."

---

### Scene 8 [5:21 - 5:26] Closing Proof (`onyx-1` Realms & Summary)
- **Playwright Actions:**
  - Return smoothly to `/explore` showing the live on-chain catalog and hold cleanly for the closing frame.
- **Voiceover (~26 words):**
  > "Three composable realms live on Onyx-1, thirteen on-chain actions with full UI parity, zero demo data, and twenty-two end-to-end tests. Own your words permanently with Byline."

---

## Production Summary
- **Total Duration:** 5:26 (326 seconds)
- **Total Voiceover:** ~442 words (~110 WPM calm, clear English narration with breathing room between actions)
- **Feature Coverage:** 100% (13/13 on-chain write functions + every Reader, Collector, Writer, and Curator UI feature).
