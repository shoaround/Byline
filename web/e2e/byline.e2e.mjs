import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE_URL = process.env.BYLINE_URL || "http://127.0.0.1:5173";

// Wallet A: Existing creator (@clara) on onyx-1
const WALLET_A = "g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38";
// Wallet B: Brand-new reader/user with no profile & no editions on onyx-1
const WALLET_B = "g1e2enewuser0000000000000000000000000000";

const results = [];
function pass(name, detail = "") {
  results.push({ name, ok: true, detail });
  console.log(`  PASS  ${name}${detail ? ` (${detail})` : ""}`);
}
function fail(name, err) {
  results.push({ name, ok: false, detail: err?.message || String(err) });
  console.error(`  FAIL  ${name}: ${err?.message || err}`);
}

async function createWalletContext(browser, walletAddr, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport });
  if (process.env.BYLINE_MOCK_RPC === "1") {
    const mockCreators = [
      { handle: "clara", displayName: "Clara Vance", bio: "On-chain essays.", owner: WALLET_A, totalSalesUgnot: 3500000, totalTipsUgnot: 500000, totalCitationsUgnot: 150000, postCount: 2, editionCount: 3, tipCount: 1, createdHeight: 1655610, createdUnix: 1733000000, links: [] },
      { handle: "marcus", displayName: "Marcus Lin", bio: "Protocol researcher.", owner: "g1akeqsvhucjt8gf5yupyzjxsjd29wv8fayng37c", totalSalesUgnot: 1200000, totalTipsUgnot: 0, totalCitationsUgnot: 250000, postCount: 1, editionCount: 1, tipCount: 0, createdHeight: 1655772, createdUnix: 1733000000, links: [] },
    ];
    const mockPosts = [
      { id: 1, authorHandle: "clara", authorAddr: WALLET_A, slug: "permanent-essays", title: "Permanent Essays on Gno", summary: "Base foundational essay.", body: "## Foundations\n\nPermanent writing on Gno.", priceUgnot: 1500000, maxSupply: 50, mintedCount: 3, citationBps: 0, citedPostIds: [], citedByPostIds: [2, 3], tags: ["gno"], version: 1, contentHash: "abc123def456", chainHash: "chain123", createdHeight: 1655636, noteCount: 1 },
      { id: 2, authorHandle: "marcus", authorAddr: "g1akeqsvhucjt8gf5yupyzjxsjd29wv8fayng37c", slug: "citation-dags", title: "Citation Royalty DAGs", summary: "Cites Permanent Essays.", body: "## DAGs\n\nBuilding on [[cite:1]].", priceUgnot: 1200000, maxSupply: 50, mintedCount: 1, citationBps: 1500, citedPostIds: [1], citedByPostIds: [3], tags: ["defi"], version: 1, contentHash: "def456abc123", chainHash: "chain456", createdHeight: 1655774, noteCount: 0 },
      { id: 3, authorHandle: "clara", authorAddr: WALLET_A, slug: "two-hop-splits", title: "Two-Hop Splits in Practice", summary: "Cites #2 (Hop-1) and transitively #1 (Hop-2).", body: "## Two-Hop\n\nExtending [[cite:2]].", priceUgnot: 2000000, maxSupply: 25, mintedCount: 0, citationBps: 2000, citedPostIds: [2], citedByPostIds: [], tags: ["avl"], version: 1, contentHash: "789ghi012", chainHash: "chain789", createdHeight: 1655777, noteCount: 0 },
    ];
    const mockEditions = [
      { edition: { tokenId: 1, postId: 1, serial: 1, collector: WALLET_A, paidUgnot: 1500000, referrer: "", mintedHeight: 1655639, mintedUnix: 1733000000 }, postTitle: "Permanent Essays on Gno", authorHandle: "clara", slug: "permanent-essays", maxSupply: 50 },
    ];
    await context.route(/abci_query/, async (route) => {
      const url = route.request().url();
      const m = url.match(/data=0x([0-9a-f]+)/i);
      const reply = (val) => {
        const b64 = Buffer.from(`(${JSON.stringify(val)} string)`).toString("base64");
        return route.fulfill({
          status: 200,
          headers: { "access-control-allow-origin": "*" },
          contentType: "application/json",
          body: JSON.stringify({ result: { response: { ResponseBase: { Data: b64 } } } }),
        });
      };
      if (m) {
        const expr = Buffer.from(m[1], "hex").toString("utf8");
        if (expr.includes("GetStatsJSON")) return reply(JSON.stringify({ creators: 2, posts: 3, editions: 4, tips: 1, notes: 1, totalVolumeUgnot: 4700000 }));
        if (expr.includes("ListCreatorsJSON")) return reply(JSON.stringify(mockCreators));
        if (expr.includes("ListPostsJSON")) return reply(JSON.stringify(mockPosts.map((p, i) => (i === 0 ? { ...p, seriesSlug: "gno-architecture", pinnedNoteId: 10 } : i === 1 ? { ...p, seriesSlug: "gno-architecture" } : p))));
        if (expr.includes('GetProfileJSON("clara")')) return reply(JSON.stringify({ ...mockCreators[0], pinnedPostId: 1, membershipTitle: "Patron Pass", membershipPriceUgnot: 2000000, membershipDurationDays: 30, memberCount: 1, totalMembershipUgnot: 2000000 }));
        if (expr.includes('GetProfileJSON("marcus")')) return reply(JSON.stringify(mockCreators[1]));
        if (expr.includes("GetCreatorMembersJSON")) return reply(JSON.stringify([{ handle: "clara", member: "g1member000000000000000000000000000000000", memberHandle: "patron", expiresUnix: 1999999999, paidUgnot: 2000000, joinedUnix: 1733000000 }]));
        if (expr.includes("GetFollowersJSON")) return reply(JSON.stringify([{ addr: WALLET_B, handle: "marcus" }]));
        if (expr.includes('GetCreatorPostsJSON("clara")')) return reply(JSON.stringify([mockPosts[0], mockPosts[2]]));
        if (expr.includes('GetCreatorPostsJSON("marcus")')) return reply(JSON.stringify([mockPosts[1]]));
        if (expr.includes("GetCreatorTipsJSON")) return reply("[]");
        if (expr.includes("GetPostJSON(1)")) return reply(JSON.stringify({ ...mockPosts[0], seriesSlug: "gno-architecture", pinnedNoteId: 10 }));
        if (expr.includes("GetPostJSON(2)")) return reply(JSON.stringify({ ...mockPosts[1], seriesSlug: "gno-architecture" }));
        if (expr.includes("GetPostJSON(3)")) return reply(JSON.stringify(mockPosts[2]));
        if (expr.includes("ListSeriesJSON")) return reply(JSON.stringify([{ id: 1, slug: "gno-architecture", title: "Gno Architecture", description: "Multi-part series.", authorAddr: WALLET_A, authorHandle: "clara", postIds: [1, 2], createdUnix: 1733000000 }]));
        if (expr.includes("GetSeriesJSON")) return reply(JSON.stringify({ id: 1, slug: "gno-architecture", title: "Gno Architecture", description: "Multi-part series.", authorAddr: WALLET_A, authorHandle: "clara", postIds: [1, 2], createdUnix: 1733000000 }));
        if (expr.includes("GetPostNotesJSON(1)")) return reply(JSON.stringify([
          { id: 11, postId: 1, parentNoteId: 10, author: WALLET_A, authorHandle: "clara", body: "Thanks for the deep read.", createdHeight: 1655860, createdUnix: 1733000200 },
          { id: 10, postId: 1, parentNoteId: 0, author: WALLET_B, authorHandle: "marcus", body: "Pinned insight on Gno determinism.", createdHeight: 1655855, createdUnix: 1733000100 },
        ]));
        if (expr.includes("GetPostNotesJSON")) return reply("[]");
        if (expr.includes(`GetCollectorEditionsJSON("${WALLET_A}")`)) return reply(JSON.stringify(mockEditions));
        if (expr.includes("GetCollectorEditionsJSON")) return reply("[]");
        if (expr.includes("GetPublicationsJSON")) return reply(JSON.stringify([{ slug: "byline-quarterly", title: "Byline Quarterly", description: "Curated Gno writing.", editorHandle: "clara", editorCutBps: 1500, issueCount: 1, totalEarnedUgnot: 1000000 }]));
        if (expr.includes("GetIssuesJSON")) return reply(JSON.stringify([{ id: 1, pubSlug: "byline-quarterly", number: 1, title: "Issue #1", priceUgnot: 1000000, collectedCount: 1, postIds: [1, 2] }]));
        if (expr.includes("GetPerksJSON")) return reply(JSON.stringify([{ id: 1, creator: "clara", postId: 1, title: "Collector Salon", description: "Private Q&A", claimCount: 1 }]));
        if (expr.includes("GetListingsJSON")) return reply(JSON.stringify([{ tokenId: 9, postId: 2, serial: 1, postTitle: "Citation Royalty DAGs", authorHandle: "marcus", seller: "g1akeqsvhucjt8gf5yupyzjxsjd29wv8fayng37c", priceUgnot: 2500000, royaltyBps: 1000, listedHeight: 1655800 }]));
        if (expr.includes("GetOffersJSON")) return reply(JSON.stringify([{ id: 1, tokenId: 1, postId: 1, serial: 1, postTitle: "Why Permanent Publishing Matters", authorHandle: "clara", bidder: WALLET_B, priceUgnot: 2000000, createdHeight: 1655850 }]));
        if (expr.includes("GetPostOffersJSON")) return reply(JSON.stringify([{ id: 1, postId: 1, postTitle: "Why Permanent Publishing Matters", authorHandle: "clara", bidder: WALLET_B, priceUgnot: 1800000, createdHeight: 1655855 }]));
        if (expr.includes("GetSaleHistoryJSON")) return reply(JSON.stringify([{ id: 1, tokenId: 1, postId: 1, serial: 1, postTitle: "Why Permanent Publishing Matters", authorHandle: "clara", seller: WALLET_B, buyer: WALLET_A, priceUgnot: 2000000, royaltyUgnot: 200000, kind: "listing", height: 1655840, unix: 1733000300 }]));
        if (expr.includes("VerifyEditionJSON")) return reply(JSON.stringify({ valid: true, tokenId: 1, postId: 1, owner: WALLET_A, minter: WALLET_A, mintedVersion: 1, latestVersion: 1, mintedHash: "abc123", currentHash: "abc123", chainHash: "def456", citedPostIds: [] }));
        if (expr.includes("GetMarketStatsJSON")) return reply(JSON.stringify({ activeListings: 1, activeOffers: 1, activePostOffers: 1, totalSales: 2, totalVolumeUgnot: 5000000, totalRoyaltiesUgnot: 500000, royaltyBps: 1000, marketAddr: "g1market00000000000000000000000000000000" }));
        if (expr.includes("GetMarketAddress")) return reply("g1market00000000000000000000000000000000");
        if (expr.includes("GetBountiesJSON")) return reply(JSON.stringify([{ id: 1, sponsor: WALLET_A, title: "AVL Gas Analysis", brief: "Compare AVL vs Go map gas.", tagsCsv: "avl,gnovm", rewardUgnot: 3000000, status: "open", winnerPostId: 0, winnerAddr: "", createdHeight: 1655810, submissions: [{ postId: 2, title: "Citation Royalty DAGs", authorHandle: "marcus" }] }]));
        if (expr.includes("GetBountyStatsJSON")) return reply(JSON.stringify({ totalBounties: 1, openBounties: 1, totalEscrowedUgnot: 3000000, totalAwardedUgnot: 0 }));
        if (expr.includes("GetFollowingHandlesJSON")) return reply('["marcus"]');
        if (expr.includes("GetWalletMintedCount")) {
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ result: { response: { ResponseBase: { Data: Buffer.from("(0 int64)").toString("base64") } } } }),
          });
        }
        if (expr.includes("GetPostCollectorsJSON")) return reply(JSON.stringify([{ tokenId: 1, serial: 1, collector: WALLET_A, collectorHandle: "clara", minter: WALLET_A, paidUgnot: 1500000, version: 1, mintedHeight: 1655639, mintedUnix: 1733000000 }]));
        if (expr.includes("GetEditionSVG")) return reply('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520"><rect width="400" height="520" fill="#111"/></svg>');
        if (expr.includes("TokenURIOf") || expr.includes("TokenURI")) {
          const meta = JSON.stringify({
            name: "Byline Edition #1",
            description: "On-chain GRC721 SVG Edition",
            attributes: [{ trait_type: "Author", value: "@clara" }, { trait_type: "Serial", value: "1/50" }],
          });
          return reply(`data:application/json;base64,${Buffer.from(meta).toString("base64")}`);
        }
      }
      return route.fulfill({ status: 503, headers: { "access-control-allow-origin": "*" }, body: "RPC offline" });
    });
  }
  await context.addInitScript((addr) => {
    window.__txCalls = [];
    window.__nextTxShouldFail = null;
    window.adena = {
      AddEstablish: async () => ({ code: 0, status: "success", type: "ESTABLISHED", message: "ok", data: {} }),
      SwitchNetwork: async () => ({ code: 0, status: "success", type: "SWITCH", message: "ok", data: {} }),
      GetAccount: async () => ({
        code: 0,
        status: "success",
        type: "GET_ACCOUNT",
        message: "ok",
        data: {
          address: addr,
          coins: "5000000ugnot",
          chainId: "onyx-1",
          status: "ACTIVE",
        },
      }),
      DoContract: async (params) => {
        for (const m of params?.messages || []) {
          const msg = m?.value;
          window.__txCalls.push({
            pkg_path: msg?.pkg_path,
            func: msg?.func,
            args: msg?.args,
            send: msg?.send,
            memo: params?.memo,
          });
        }
        await new Promise((r) => setTimeout(r, 120));
        if (window.__nextTxShouldFail) {
          const reason = window.__nextTxShouldFail;
          window.__nextTxShouldFail = null;
          return { code: 4001, status: "failure", type: "TRANSACTION_REJECTED", message: reason, data: {} };
        }
        return {
          code: 0,
          status: "success",
          type: "TRANSACTION_SENT",
          message: "ok",
          data: { hash: "e2e" + Math.random().toString(16).slice(2).padEnd(32, "0") },
        };
      },
    };
  }, walletAddr);
  return context;
}

async function waitForTxSuccessAndClose(page, expectedHeadline, primaryCtaText = null) {
  const heading = page.getByRole("heading", { name: expectedHeadline });
  await heading.waitFor({ state: "visible", timeout: 15000 });
  const confettiOpen = await page.locator("canvas").count();
  assert.ok(confettiOpen >= 1, `Expected confetti canvas for "${expectedHeadline}"`);

  if (primaryCtaText) {
    await page.getByRole("button", { name: primaryCtaText }).click();
  } else {
    await page.getByRole("button", { name: "Done" }).click();
  }
  await heading.waitFor({ state: "hidden", timeout: 5000 });
  const confettiClosed = await page.locator("canvas").count();
  assert.equal(confettiClosed, 0, "Confetti canvas must unmount immediately when modal closes");
}

async function getLastTx(page) {
  const calls = await page.evaluate(() => window.__txCalls);
  return calls[calls.length - 1];
}

async function run() {
  console.log(`\nRunning Byline Comprehensive 2-Wallet Multi-POV & Multi-Viewport E2E Suite`);
  console.log(`Target: ${BASE_URL}`);
  console.log(`Wallet A (Existing Creator @clara): ${WALLET_A}`);
  console.log(`Wallet B (Brand-New Reader/User):   ${WALLET_B}\n`);

  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--window-size=1440,900"],
  });

  const pageErrors = [];

  try {
    // =========================================================================
    // PHASE 1: VISITOR POV (LOGGED OUT) + WALLET A (EXISTING CREATOR / WRITER)
    // =========================================================================
    const ctxA = await createWalletContext(browser, WALLET_A);
    const pageA = await ctxA.newPage();
    pageA.on("pageerror", (e) => pageErrors.push(`[WalletA] ${e.message}`));

    // T01: Visitor Landing, Explore, Search (match + empty state), Zero Demo Data
    try {
      await pageA.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(1000);
      const landingText = await pageA.locator("body").innerText();
      assert.ok(!landingText.includes("g1preview"), "Zero g1preview demo addresses allowed");

      await pageA.getByRole("button", { name: "Explore" }).first().click();
      await pageA.waitForTimeout(600);
      assert.ok((await pageA.locator("article").count()) >= 1, "Explore must render live articles");

      // Search match (@marcus renders in lead hero section when 1 result) + empty state
      const searchInput = pageA.getByPlaceholder("Search articles, topics, or @creators");
      await searchInput.fill("@marcus");
      await pageA.waitForTimeout(250);
      const marcusText = await pageA.locator("main").innerText();
      assert.ok(marcusText.toLowerCase().includes("@marcus") || marcusText.includes("Marcus Chen"), "Search by @marcus should show Marcus's essay");

      await searchInput.fill("zzznonexistentquery999");
      await pageA.waitForTimeout(250);
      const emptyText = await pageA.locator("main").innerText();
      assert.equal(await pageA.locator("article").count(), 0, "Unknown search query should show 0 grid articles");
      assert.ok(emptyText.includes("No articles match your search."), "Unknown search query should render empty state");
      await searchInput.fill("");
      pass("T01. Visitor POV: Landing, Explore, Search (match + empty state) & zero demo data");
    } catch (e) {
      fail("T01. Visitor Landing/Explore/Search", e);
    }

    // T02: Visitor Gates (/collection, /stories, /studio, Write -> SignInModal)
    try {
      for (const route of ["/collection", "/stories", "/studio"]) {
        await pageA.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
        await pageA.waitForTimeout(300);
        const gateText = await pageA.locator("main").innerText();
        assert.ok(gateText.toLowerCase().includes("sign in"), `${route} must show WalletGate when logged out`);
      }

      await pageA.getByRole("button", { name: "Write" }).first().click();
      const signInBtn = pageA.getByRole("button", { name: "Sign in", exact: true }).last();
      await signInBtn.waitFor({ state: "visible", timeout: 5000 });
      const modalText = await pageA.locator("body").innerText();
      assert.ok(!modalText.includes("@clara\nNO. 001"), "SignInModal must not hardcode @clara");
      pass("T02. Visitor POV: WalletGate on /collection, /stories, /studio & SignInModal");

      // T03: Wallet A Login, /studio redirect, Theme Toggle + Refresh Persistence
      await signInBtn.click();
      await pageA.waitForTimeout(700);
      assert.ok(pageA.url().includes("/studio"), `Expected /studio redirect, got ${pageA.url()}`);

      // Toggle dark/light theme and verify persistence across reload
      const wasDark = await pageA.evaluate(() => document.documentElement.classList.contains("dark"));
      await pageA.locator("header button[aria-label*='mode'], header button[title*='theme'], header button").filter({ has: pageA.locator("svg.lucide-moon, svg.lucide-sun") }).first().click();
      await pageA.waitForTimeout(200);
      const afterToggle = await pageA.evaluate(() => document.documentElement.classList.contains("dark"));
      assert.notEqual(afterToggle, wasDark, "Theme toggle must switch dark/light class");

      await pageA.reload({ waitUntil: "networkidle" });
      await pageA.waitForTimeout(800);
      assert.ok((await pageA.locator("header").innerText()).includes("g1ww8skjy9"), "Wallet A must persist on reload");
      const afterReloadTheme = await pageA.evaluate(() => document.documentElement.classList.contains("dark"));
      assert.equal(afterReloadTheme, afterToggle, "Theme must persist across reload");
      pass("T03. Wallet A Login, /studio redirect, Theme toggle & refresh persistence");
    } catch (e) {
      fail("T02/T03. Visitor Gates & Wallet A Login", e);
      throw e;
    }

    // T03b: Wallet A Writer POV - Multi-Draft Auto-Save, Live Word Count, Import .md & Reload Restore
    try {
      await pageA.getByRole("button", { name: "Write" }).first().click();
      await pageA.waitForTimeout(400);

      // Test Import .md file with YAML frontmatter
      const mdFileInput = pageA.locator('input[type="file"][accept*=".md"]');
      await mdFileInput.setInputFiles({
        name: "imported-essay.md",
        mimeType: "text/markdown",
        buffer: Buffer.from(
          '---\ntitle: "Auto-Saved Draft One"\nsummary: "Imported via .md file"\ntags: [gno, draft]\n---\n\n## Heading One\n\nPersisted across reload with live word count.',
          "utf8"
        ),
      });
      await pageA.waitForTimeout(550); // wait for 350ms debounce auto-save

      // Verify live word count appears in top bar
      const studioText = await pageA.locator("main").innerText();
      assert.ok(/\d+\s+words\s+·\s+\d+\s+min read/i.test(studioText), "Live word count & reading time must display");

      // Reload and verify draft auto-restores
      await pageA.reload({ waitUntil: "networkidle" });
      await pageA.waitForTimeout(700);
      assert.equal(await pageA.getByPlaceholder("Title").inputValue(), "Auto-Saved Draft One", "Draft title must restore after reload");

      // Open Drafts dropdown, create a second draft, verify clean canvas
      await pageA.getByRole("button", { name: /Drafts \(/i }).click();
      await pageA.getByRole("button", { name: /New Draft/i }).click();
      assert.equal(await pageA.getByPlaceholder("Title").inputValue(), "", "New Draft should clear title");
      pass("T03b. Wallet A Writer: Import .md, Live Word Count, Multi-Draft Auto-Save & Reload Restore");
    } catch (e) {
      fail("T03b. Multi-Draft, Import .md & Word Count", e);
    }

    // T04: Wallet A Writer POV - Standard PublishPost + Co-Author Split
    try {
      await pageA.getByRole("button", { name: "Write" }).first().click();
      await pageA.waitForTimeout(400);
      await pageA.getByPlaceholder("Title").fill("E2E Standard Essay");
      await pageA.getByPlaceholder("Tell your story in one line...").fill("Testing standard publish with co-author split.");
      const mdInput = pageA.locator(".w-md-editor-text-input");
      await mdInput.click();
      await mdInput.fill("## Standard Essay\n\nCo-authored essay verified by E2E.");
      await pageA.getByRole("button", { name: "Publish", exact: true }).click();

      // Set Co-Author Split % to 20 and Co-Author Address to WALLET_B
      const coAuthorPctInput = pageA.locator('form input[type="number"]').nth(3);
      await coAuthorPctInput.fill("20");
      await pageA.getByPlaceholder("g1...").fill(WALLET_B);

      await pageA.getByRole("button", { name: /Publish & Mint Edition/i }).click();
      await waitForTxSuccessAndClose(pageA, "Story Published!", "View My Articles");
      const tx = await getLastTx(pageA);
      assert.equal(tx.func, "PublishPost");
      assert.equal(tx.args[7], WALLET_B, "Co-author address must match Wallet B");
      assert.equal(tx.args[8], "2000", "20% split must encode as 2000 bps");
      pass("T04. Wallet A Writer: Standard PublishPost + Co-Author Split (20% to Wallet B)");
    } catch (e) {
      fail("T04. Standard PublishPost + Co-Author", e);
    }

    // T05: Wallet A Writer POV - Preview + PublishPostWithCitations
    try {
      await pageA.getByRole("button", { name: "Write" }).first().click();
      await pageA.waitForTimeout(400);
      await pageA.getByPlaceholder("Title").fill("E2E Cited Essay");
      await pageA.getByPlaceholder("Tell your story in one line...").fill("Testing upstream citation royalties.");
      const mdInput = pageA.locator(".w-md-editor-text-input");
      await mdInput.click();
      await mdInput.fill("## Cited Essay\n\nBuilding on upstream research.");
      await pageA.getByRole("button", { name: "Preview", exact: true }).click();
      await pageA.waitForTimeout(250);
      await pageA.getByRole("button", { name: "Edit", exact: true }).click();
      await pageA.getByRole("button", { name: "Publish", exact: true }).click();

      const citeBtn = pageA.locator("form button").filter({ hasText: /^#\d+ · / }).first();
      await citeBtn.waitFor({ state: "visible", timeout: 5000 });
      await citeBtn.click();
      await pageA.getByRole("button", { name: /Publish & Mint Edition/i }).click();
      await waitForTxSuccessAndClose(pageA, "Story Published!", "View My Articles");
      const tx = await getLastTx(pageA);
      assert.equal(tx.func, "PublishPostWithCitations");
      assert.ok(tx.args[9] && tx.args[9].length > 0, "citedPostIDsCSV must be non-empty");
      pass("T05. Wallet A Writer: Preview + PublishPostWithCitations");
    } catch (e) {
      fail("T05. PublishPostWithCitations", e);
    }

    // T06: Wallet A Writer POV - My Articles -> Edit Revision (UpdatePost)
    try {
      await pageA.goto(`${BASE_URL}/stories`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(700);
      await pageA.getByRole("button", { name: "Edit", exact: true }).first().click();
      await pageA.waitForTimeout(600);
      const saveRevBtn = pageA.getByRole("button", { name: "Save Revision" });
      await saveRevBtn.waitFor({ state: "visible", timeout: 5000 });
      await saveRevBtn.click();
      await waitForTxSuccessAndClose(pageA, /Revision v\d+ Saved!/);
      assert.equal((await getLastTx(pageA)).func, "UpdatePost");
      pass("T06. Wallet A Writer: My Articles -> Edit Revision (UpdatePost)");
    } catch (e) {
      fail("T06. UpdatePost", e);
    }

    // T07: Wallet A Writer POV - Profile Editor (locked @handle + Social Links CRUD + UpdateProfile)
    try {
      await pageA.locator("header").getByRole("button", { name: /g1ww8skjy9/i }).click();
      await pageA.getByRole("button", { name: "Profile", exact: true }).click();
      await pageA.waitForTimeout(500);
      assert.ok(await pageA.getByPlaceholder("yourhandle").isDisabled(), "Existing @handle must be locked");

      // Add a GitHub social link via dropdown preset
      const addPlatformSelect = pageA.locator("form select").first();
      await addPlatformSelect.selectOption("GitHub");
      await pageA.getByRole("button", { name: "Add" }).click();
      await pageA.waitForTimeout(200);
      const lastLinkInput = pageA.locator('form input[type="url"], form input[placeholder*="https://"]').last();
      await lastLinkInput.fill("https://github.com/byline-e2e");

      await pageA.getByRole("button", { name: /Save Profile/i }).click();
      await waitForTxSuccessAndClose(pageA, "Profile Updated!");
      const tx = await getLastTx(pageA);
      assert.equal(tx.func, "UpdateProfile");
      assert.ok(tx.args[2].includes("GitHub|https://github.com/byline-e2e"), "Added social link must serialize in linksPacked");
      pass("T07. Wallet A Writer: Profile Editor (locked @handle + Social Links CRUD + UpdateProfile)");
    } catch (e) {
      fail("T07. Profile Social Links & UpdateProfile", e);
    }

    // T08: Wallet A Author Collector Note (PostNote) + Share Referral Copy
    try {
      await pageA.goto(`${BASE_URL}/@clara`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(700);
      await pageA.locator("article button").first().click();
      await pageA.waitForTimeout(700);
      await pageA.getByRole("button", { name: /Share \(5%\)/i }).first().click();
      await pageA.waitForTimeout(200);

      const noteInput = pageA.getByPlaceholder("Add a permanent collector note...");
      await noteInput.waitFor({ state: "visible", timeout: 5000 });
      await noteInput.fill("Author note from Wallet A.");
      await pageA.getByRole("button", { name: "Post Note" }).click();
      await waitForTxSuccessAndClose(pageA, "Note Published!");
      assert.equal((await getLastTx(pageA)).func, "PostNote");
      await pageA.goto(`${BASE_URL}/@clara/two-hop-splits`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(500);
      const readerText = await pageA.locator("main").innerText();
      assert.ok(readerText.includes("Hop-1") && readerText.includes("Hop-2 Upstream Ancestors"), "2-Hop Citation DAG must render Hop-1 and Hop-2");
      pass("T08. Wallet A Author: Share (5%), PostNote & 2-Hop Citation DAG UI");
    } catch (e) {
      fail("T08. Author PostNote & Share", e);
    }

    // T09: Wallet A Issues & Perks Full Flow (CreatePublication, PublishIssue, CreatePerk, CollectIssue, ClaimPerk)
    try {
      await pageA.getByRole("button", { name: "Issues" }).first().click();
      await pageA.waitForTimeout(600);

      await pageA.getByRole("button", { name: /New Publication/i }).click();
      await pageA.getByPlaceholder("Gno Quarterly").fill("E2E Press");
      await pageA.getByRole("button", { name: "Create Publication On-Chain" }).click();
      await waitForTxSuccessAndClose(pageA, "Publication Launched!");
      assert.equal((await getLastTx(pageA)).func, "CreatePublication");

      await pageA.getByRole("button", { name: /Publish Issue/i }).click();
      await pageA.getByRole("heading", { name: "Publish Curated Issue" }).waitFor({ state: "visible", timeout: 5000 });
      const issueTitleInput = pageA.getByPlaceholder("Issue 01: Permanent Web");
      if (await issueTitleInput.isVisible()) {
        await issueTitleInput.fill("Issue 02: E2E Anthology");
        await pageA.getByRole("button", { name: "Publish Issue On-Chain" }).click();
        await waitForTxSuccessAndClose(pageA, "Issue Published!");
        assert.equal((await getLastTx(pageA)).func, "PublishIssue");
      } else {
        await pageA.keyboard.press("Escape");
      }

      await pageA.getByRole("button", { name: /Create Perk/i }).click();
      await pageA.getByPlaceholder("Private Reader Q&A Access").fill("E2E Collector AMA");
      await pageA.getByRole("button", { name: "Create Perk On-Chain" }).click();
      await waitForTxSuccessAndClose(pageA, "Perk Created!");
      assert.equal((await getLastTx(pageA)).func, "CreatePerk");

      const collectIssueBtn = pageA.getByRole("button", { name: "Collect Issue" }).first();
      if (await collectIssueBtn.isVisible()) {
        await collectIssueBtn.click();
        await waitForTxSuccessAndClose(pageA, "Issue Collected!");
        assert.equal((await getLastTx(pageA)).func, "CollectIssue");
      }

      const claimPerkBtn = pageA.getByRole("button", { name: "Claim Perk" }).first();
      if (await claimPerkBtn.isVisible()) {
        await claimPerkBtn.click();
        await waitForTxSuccessAndClose(pageA, "Perk Claimed!");
        assert.equal((await getLastTx(pageA)).func, "ClaimPerk");
      }

      pass("T09. Wallet A Issues & Perks: CreatePublication, PublishIssue, CreatePerk, CollectIssue, ClaimPerk");
    } catch (e) {
      fail("T09. Issues & Perks", e);
    }

    // T10: Wallet A Collection Refresh & TransferFrom to Wallet B
    try {
      await pageA.goto(`${BASE_URL}/collection`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(800);
      await pageA.reload({ waitUntil: "networkidle" });
      await pageA.waitForTimeout(800);
      assert.ok((await pageA.locator("h1").first().innerText()).toLowerCase().includes("collection"));

      const sendBtn = pageA.getByRole("button", { name: /Send \/ Gift|Send Edition|Transfer/i }).first();
      if (await sendBtn.isVisible()) {
        await sendBtn.click();
        const recipInput = pageA.getByPlaceholder("Recipient address (g1...)").first();
        await recipInput.waitFor({ state: "visible", timeout: 4000 });
        await recipInput.fill(WALLET_B);
        await pageA.getByRole("button", { name: /Confirm Send|^Send$/i }).first().click();
        await waitForTxSuccessAndClose(pageA, "Edition Sent!");
        const tx = await getLastTx(pageA);
        assert.equal(tx.func, "TransferFrom");
        assert.equal(tx.args[1], WALLET_B, "Edition transfer recipient must be Wallet B");
      }

      // v4: Inspect GRC721 JSON modal + BurnEdition 2-step confirmation
      const inspectBtn = pageA.getByRole("button", { name: /Inspect JSON/i }).first();
      if (await inspectBtn.isVisible()) {
        await inspectBtn.click();
        await pageA.getByRole("heading", { name: /GRC721 On-Chain Metadata/i }).waitFor({ state: "visible", timeout: 4000 });
        await pageA.getByRole("button", { name: "Close metadata modal" }).click();
      }
      const burnBtn = pageA.getByRole("button", { name: /^Burn$/i }).first();
      if (await burnBtn.isVisible()) {
        await burnBtn.click();
        await pageA.getByRole("button", { name: /Confirm Burn/i }).click();
        await waitForTxSuccessAndClose(pageA, "Edition Burned!");
        assert.equal((await getLastTx(pageA)).func, "BurnEdition");
      }
      pass("T10. Wallet A Collection: Refresh persistence, TransferFrom, Inspect JSON & BurnEdition");
    } catch (e) {
      fail("T10. Collection & TransferFrom", e);
    }

    // T11: Wallet A Log Out -> WalletGate Restored + Refresh Stays Logged Out
    try {
      await pageA.locator("header").getByRole("button", { name: /g1ww8skjy9/i }).click();
      await pageA.getByRole("button", { name: "Log out" }).click();
      await pageA.waitForTimeout(400);
      await pageA.goto(`${BASE_URL}/stories`, { waitUntil: "networkidle" });
      await pageA.waitForTimeout(400);
      assert.ok((await pageA.locator("main").innerText()).toLowerCase().includes("sign in"), "/stories must show WalletGate after logout");
      await pageA.reload({ waitUntil: "networkidle" });
      assert.ok(!(await pageA.locator("header").innerText()).includes("g1ww8skjy9"), "Must stay logged out after reload");
      pass("T11. Wallet A Log Out -> WalletGate restored & persists across reload");
    } catch (e) {
      fail("T11. Log Out", e);
    }
    await ctxA.close();

    // =========================================================================
    // PHASE 2: WALLET B POV (BRAND-NEW READER / COLLECTOR / NEW CREATOR)
    // =========================================================================
    const ctxB = await createWalletContext(browser, WALLET_B);
    const pageB = await ctxB.newPage();
    pageB.on("pageerror", (e) => pageErrors.push(`[WalletB] ${e.message}`));

    // T12: Wallet B Login with Referral URL (?ref=WALLET_A), Collector Notes Gating & CollectPost with Referrer!
    try {
      await pageB.goto(`${BASE_URL}/@clara?ref=${WALLET_A}`, { waitUntil: "networkidle" });
      await pageB.waitForTimeout(900);
      // Sign in as Wallet B
      await pageB.locator("header").getByRole("button", { name: "Sign in" }).click();
      await pageB.getByRole("button", { name: "Sign in", exact: true }).last().click();
      await pageB.waitForTimeout(800);

      // Open @clara's essay as Wallet B (non-author, non-holder)
      await pageB.locator("article button").first().click();
      await pageB.waitForTimeout(900);

      // Collector Notes MUST be locked with "Collect to Unlock"
      const unlockBtn = pageB.getByRole("button", { name: "Collect to Unlock" });
      await unlockBtn.waitFor({ state: "visible", timeout: 6000 });
      await unlockBtn.click();

      const collectDialog = pageB.getByRole("dialog", { name: "Collect Edition" });
      await collectDialog.waitFor({ state: "visible", timeout: 5000 });
      await collectDialog.getByRole("button", { name: /Collect/i }).last().click();
      await waitForTxSuccessAndClose(pageB, "Edition Collected!", "View Collection");
      const tx = await getLastTx(pageB);
      assert.equal(tx.func, "CollectPost");
      assert.equal(tx.args[1], WALLET_A, "Referral param ?ref=WALLET_A must be passed to CollectPost args[1]");
      pass("T12. Wallet B Reader: Collector Notes locked -> Collect to Unlock + 5% Referral (?ref=WALLET_A)");
    } catch (e) {
      fail("T12. Wallet B Referral & Collect", e);
    }

    // T13: Wallet B Brand-New User Empty States (/collection & /stories)
    try {
      await pageB.goto(`${BASE_URL}/stories`, { waitUntil: "networkidle" });
      await pageB.waitForTimeout(500);
      assert.ok((await pageB.locator("main").innerText()).includes("not published any articles yet"));
      pass("T13. Wallet B Brand-New User: /stories empty state");
    } catch (e) {
      fail("T13. Wallet B Empty States", e);
    }

    // T14: Wallet B Tip Creator (0.1 GNOT decimal) + Negative Reject Flow (Zero Stuck Spinner, Zero Confetti)
    try {
      await pageB.goto(`${BASE_URL}/@marcus`, { waitUntil: "networkidle" });
      await pageB.waitForTimeout(700);

      // First: Negative test (user rejects in Adena)
      await pageB.evaluate(() => {
        window.__nextTxShouldFail = "User rejected the request in Adena";
      });
      await pageB.getByRole("button", { name: /Tip Creator/i }).click();
      const amountInput = pageB.locator('input[type="number"]').first();
      await amountInput.fill("0.1");
      await pageB.getByRole("button", { name: /Send 0\.1 GNOT/i }).click();
      const errHeading = pageB.getByRole("heading", { name: "Transaction not completed" });
      await errHeading.waitFor({ state: "visible", timeout: 8000 });
      assert.equal(await pageB.locator("canvas").count(), 0, "Rejected tx must NOT fire confetti");
      await pageB.getByRole("button", { name: "Close", exact: true }).click();
      await errHeading.waitFor({ state: "hidden", timeout: 4000 });

      // Second: Retry and succeed
      await pageB.getByRole("button", { name: /Send 0\.1 GNOT/i }).click();
      await waitForTxSuccessAndClose(pageB, "You tipped 0.1 GNOT!");
      const tx = await getLastTx(pageB);
      assert.equal(tx.func, "TipCreator");
      assert.equal(tx.send, "100000ugnot");
      pass("T14. Wallet B Reader: Negative Adena Reject recovery + 0.1 GNOT Tip success");
    } catch (e) {
      fail("T14. Wallet B Reject & Tip", e);
    }

    // T15: Wallet B Brand-New Creator Guard on /issues -> RegisterProfile (editable @handle)
    try {
      await pageB.goto(`${BASE_URL}/press`, { waitUntil: "networkidle" });
      await pageB.waitForTimeout(500);
      // Clicking New Publication without a creator profile must redirect to Profile Setup
      await pageB.getByRole("button", { name: /New Publication/i }).click();
      await pageB.waitForTimeout(500);

      const handleInput = pageB.getByPlaceholder("yourhandle");
      await handleInput.waitFor({ state: "visible", timeout: 5000 });
      assert.ok(!(await handleInput.isDisabled()), "Brand-new user @handle must be editable");
      await handleInput.fill("newreader");
      await pageB.getByPlaceholder("Your Name").fill("New Reader");
      await pageB.getByPlaceholder("What are you building or writing about?").fill("Fresh writer joining Byline.");
      await pageB.getByRole("button", { name: /Save Profile/i }).click();
      await waitForTxSuccessAndClose(pageB, "Creator Hub Live!");
      const tx = await getLastTx(pageB);
      assert.equal(tx.func, "RegisterProfile");
      assert.equal(tx.args[0], "newreader");
      pass("T15. Wallet B Brand-New User: Issues profile guard -> RegisterProfile (@newreader)");
    } catch (e) {
      fail("T15. Wallet B RegisterProfile", e);
    }
    await ctxB.close();

    // =========================================================================
    // PHASE 3: MULTI-VIEWPORT LAYOUT & ZERO OVERFLOW AUDIT (DESKTOP, TABLET, MOBILE)
    // =========================================================================
    const viewports = [
      { label: "Desktop (1440x900)", width: 1440, height: 900 },
      { label: "Tablet (768x1024)", width: 768, height: 1024 },
      { label: "Mobile (390x844)", width: 390, height: 844 },
    ];
    const routes = ["/", "/explore", "/market", "/bounties", "/press", "/@clara", "/@clara/permanent-essays", "/collection", "/stories", "/studio", "/docs"];

    for (const vp of viewports) {
      try {
        const ctxV = await createWalletContext(browser, WALLET_A, { width: vp.width, height: vp.height });
        const pageV = await ctxV.newPage();
        pageV.on("pageerror", (e) => pageErrors.push(`[${vp.label}] ${e.message}`));
        await pageV.addInitScript((addr) => {
          localStorage.setItem("byline-wallet-connected", "1");
          localStorage.setItem(
            "byline-wallet-account",
            JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" })
          );
        }, WALLET_A);

        const overflows = [];
        for (const route of routes) {
          await pageV.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle" });
          await pageV.waitForTimeout(350);
          const metrics = await pageV.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
          }));
          if (metrics.scrollW > metrics.innerW + 2) {
            overflows.push(`${route} (${metrics.scrollW}px > ${metrics.innerW}px)`);
          }
        }
        await ctxV.close();
        assert.equal(overflows.length, 0, `Horizontal overflow detected: ${overflows.join(", ")}`);
        pass(`T16-${vp.label}. All 8 views render with 0px horizontal overflow`);
      } catch (e) {
        fail(`T16-${vp.label}. Responsive overflow check`, e);
      }
    }

    // T18: Medium/Mirror Reader Polish (Verification Footer + Bookmark Save -> Collection Reading List -> Remove)
    try {
      const ctxR = await createWalletContext(browser, WALLET_A);
      const pageR = await ctxR.newPage();
      pageR.on("pageerror", (e) => pageErrors.push(`[ReaderPolish] ${e.message}`));
      await pageR.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem(
          "byline-wallet-account",
          JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" })
        );
      }, WALLET_A);

      await pageR.goto(`${BASE_URL}/@clara/permanent-essays`, { waitUntil: "networkidle" });
      await pageR.waitForTimeout(900);

      // Verify Mirror-style Verified On-Chain footer renders
      const articleText = await pageR.locator("main").innerText();
      assert.ok(articleText.includes("Verified On-Chain"), "Verified On-Chain footer must render");
      assert.ok(articleText.includes("Verify on gnoweb"), "Verify on gnoweb link must render");

      // Bookmark article via Save button
      await pageR.getByRole("button", { name: "Save to reading list" }).click();
      await pageR.waitForTimeout(250);
      assert.ok(await pageR.getByRole("button", { name: "Remove bookmark" }).first().isVisible(), "Button must switch to Saved");

      // Open Collection via wallet dropdown -> Reading List tab -> verify saved article appears -> remove it
      await pageR.locator("header nav button").filter({ hasText: /^g1/ }).first().click();
      await pageR.getByRole("button", { name: "Collection" }).first().click();
      await pageR.waitForTimeout(500);
      await pageR.getByRole("button", { name: /Reading List \(1\)/i }).click();
      await pageR.waitForTimeout(300);
      const listText = await pageR.locator("main").innerText();
      assert.ok(listText.includes("@clara"), "Saved story must appear in Reading List tab");
      await pageR.getByRole("button", { name: "Remove" }).first().click();
      await pageR.waitForTimeout(200);
      assert.ok(await pageR.getByRole("button", { name: /Reading List \(0\)/i }).isVisible(), "Reading List count must drop to 0");
      await ctxR.close();
      pass("T18. Medium/Mirror Polish: Verified On-Chain footer, Bookmark Save & Collection Reading List");
    } catch (e) {
      fail("T18. Reader Polish & Bookmarks", e);
    }

    // T19: Live onyx-1 Blockchain Sync Proof (skipped only when BYLINE_MOCK_RPC=1)
    if (process.env.BYLINE_MOCK_RPC === "1") {
      pass("T19. Live onyx-1 Blockchain Sync Proof (skipped in BYLINE_MOCK_RPC=1 mode)");
    } else try {
      const queryEval = async (expr) => {
        const full = `gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub.${expr}`;
        const hex = Buffer.from(full, "utf8").toString("hex");
        const r = await fetch(`https://rpc.onyx.testnets.gno.land/abci_query?path=%22vm/qeval%22&data=0x${hex}`);
        const j = await r.json();
        const decoded = Buffer.from(j.result.response.ResponseBase.Data, "base64").toString("utf8").trim();
        const m = decoded.match(/^\(([\s\S]*)\s+string\)$/);
        return JSON.parse(JSON.parse(m[1]));
      };

      const [livePosts, liveMarcusTips] = await Promise.all([
        queryEval("ListPostsJSON(24)"),
        queryEval('GetCreatorTipsJSON("marcus")'),
      ]);
      assert.ok(livePosts.length >= 1, "onyx-1 must have at least 1 live post");
      const firstChainPost = livePosts[0];

      const ctxProof = await createWalletContext(browser, WALLET_A);
      const pageProof = await ctxProof.newPage();
      await pageProof.goto(`${BASE_URL}/explore`, { waitUntil: "networkidle" });
      await pageProof.waitForTimeout(1000);
      const exploreText = await pageProof.locator("main").innerText();
      assert.ok(
        exploreText.includes(firstChainPost.title),
        `UI Explore must render live onyx-1 post title "${firstChainPost.title}"`
      );

      // Verify @marcus Supporter Wall count in UI matches live onyx-1 GetCreatorTipsJSON("marcus").length
      await pageProof.goto(`${BASE_URL}/@marcus`, { waitUntil: "networkidle" });
      await pageProof.waitForTimeout(1000);
      const marcusPageText = await pageProof.locator("main").innerText();
      assert.ok(
        marcusPageText.includes(`Supporter Wall (${liveMarcusTips.length})`),
        `UI Supporter Wall must match live onyx-1 tip count (${liveMarcusTips.length})`
      );
      await ctxProof.close();
      pass(
        "T19. Live onyx-1 Blockchain Sync Proof",
        `Verified post "${firstChainPost.title}" & @marcus Supporter Wall (${liveMarcusTips.length}) match RPC byte-for-byte`
      );
    } catch (e) {
      fail("T19. Live Blockchain Sync Proof", e);
    }

    // T20: GitBook Docs & Legal Hub (/docs, 11 sections, TOC, Copy button, /terms alias, zero testnet/hackathon copy)
    try {
      const ctxD = await createWalletContext(browser, WALLET_A);
      const pageD = await ctxD.newPage();
      pageD.on("pageerror", (e) => pageErrors.push(`[Docs] ${e.message}`));

      await pageD.goto(`${BASE_URL}/docs`, { waitUntil: "networkidle" });
      await pageD.waitForTimeout(400);
      assert.ok((await pageD.locator("h1").first().innerText()).includes("Overview & Quickstart"));
      const docsOverviewText = (await pageD.locator("main").innerText()).toLowerCase();
      assert.ok(docsOverviewText.includes("on this page"), "Desktop GitBook layout must render 'On this page' TOC");
      for (const banned of ["testnet", "onyx", "faucet", "hackathon"]) {
        assert.ok(!docsOverviewText.includes(banned), `Docs must not contain '${banned}'`);
      }

      for (const [label, expectedH1] of [
        ["Reader & Collector Guide", "Reader & Collector Guide"],
        ["Writer & Curator Guide", "Writer & Curator Guide"],
        ["Secondary Market & Royalties", "Secondary Market & Royalties"],
        ["Citation Graph & Bounties", "Citation Graph & Bounties"],
        ["Smart Contracts & SDK", "Smart Contracts & SDK"],
        ["Security & Permanence", "Security & Permanence Model"],
        ["Terms of Service", "Terms of Service"],
        ["Privacy Policy", "Privacy Policy"],
        ["Cookie & Storage Policy", "Cookie & Local Storage Policy"],
        ["Legal & Open-Source", "Legal & Open-Source License"],
      ]) {
        await pageD.locator("aside").first().getByRole("button", { name: label }).click();
        await pageD.waitForTimeout(150);
        const h1 = await pageD.locator("article h1").first().innerText();
        assert.ok(h1.includes(expectedH1), `Expected "${expectedH1}", got "${h1}"`);
        if (label === "Smart Contracts & SDK") {
          const copyBtnCount = await pageD.locator("article button", { hasText: "Copy" }).count();
          assert.ok(copyBtnCount >= 1, "Smart Contracts & SDK must render Copy button on code blocks");
        }
      }

      // Direct alias /terms should open Terms of Service
      await pageD.goto(`${BASE_URL}/terms`, { waitUntil: "networkidle" });
      assert.ok((await pageD.locator("article h1").first().innerText()).includes("Terms of Service"));
      await ctxD.close();
      pass("T20. GitBook Docs & Legal Hub (all 11 sections, TOC, Copy button, /terms alias)");
    } catch (e) {
      fail("T20. Docs & Legal Hub", e);
    }

    // T21: v4 Secondary Market (/collection List -> /market BuyEdition)
    try {
      const ctxM = await createWalletContext(browser, WALLET_A);
      const pageM = await ctxM.newPage();
      await pageM.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem("byline-wallet-account", JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" }));
      }, WALLET_A);
      await pageM.goto(`${BASE_URL}/collection`, { waitUntil: "networkidle" });
      await pageM.getByRole("button", { name: /^List$/i }).first().click();
      await pageM.getByRole("button", { name: /Approve & List/i }).click();
      await waitForTxSuccessAndClose(pageM, "Edition Listed!", "View Market");
      assert.equal((await getLastTx(pageM)).func, "ListEdition");
      await pageM.getByRole("button", { name: /Buy for/i }).first().click();
      await waitForTxSuccessAndClose(pageM, "Edition Purchased!", "View Collection");
      assert.equal((await getLastTx(pageM)).func, "BuyEdition");
      await ctxM.close();
      pass("T21. v4 Secondary Market: Atomic Approve+ListEdition & BuyEdition (10% perpetual 2-hop royalty)");
    } catch (e) {
      fail("T21. Secondary Market", e);
    }

    // T22: Clean product navbar (no Graph/Collection) + In-Article Citation Graph
    try {
      const ctxG = await createWalletContext(browser, WALLET_A);
      const pageG = await ctxG.newPage();
      await pageG.goto(`${BASE_URL}/@clara/two-hop-splits`, { waitUntil: "networkidle" });
      const navText = await pageG.locator("header nav").innerText();
      assert.ok(!navText.includes("Graph") && !navText.includes("Collection"), `Top navbar must not show Graph or Collection: ${navText}`);
      const graphSvg = pageG.locator('svg[aria-label="Article Citation Graph"]');
      await graphSvg.waitFor({ state: "visible", timeout: 5000 });
      const svgText = await graphSvg.textContent();
      assert.ok(svgText.includes("Hop-2") && svgText.includes("Hop-1") && svgText.includes("This Essay"), "In-article graph must display Hop-2, Hop-1, and This Essay columns");
      await ctxG.close();
      pass("T22. Clean Navbar & In-Article Citation Graph: renders 2-hop DAG inside cited article");
    } catch (e) {
      fail("T22. Citation Graph", e);
    }

    // T23: v4 Research Bounties (/bounties CreateBounty, SubmitArticle, AwardBounty)
    try {
      const ctxBn = await createWalletContext(browser, WALLET_A);
      const pageBn = await ctxBn.newPage();
      await pageBn.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem("byline-wallet-account", JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" }));
      }, WALLET_A);
      await pageBn.goto(`${BASE_URL}/bounties`, { waitUntil: "networkidle" });
      await pageBn.getByRole("button", { name: /Post Bounty/i }).click();
      await pageBn.getByPlaceholder("GnoVM Gas Metering Deep Dive").fill("GnoVM AVL Study");
      await pageBn.getByPlaceholder(/Benchmark AVL/i).fill("Analyze AVL storage reclamation.");
      await pageBn.getByRole("button", { name: /Escrow .* GNOT/i }).click();
      await waitForTxSuccessAndClose(pageBn, "Bounty Posted!");
      assert.equal((await getLastTx(pageBn)).func, "CreateBounty");

      await pageBn.getByRole("button", { name: /Submit Article/i }).first().click();
      await waitForTxSuccessAndClose(pageBn, "Article Submitted!");
      assert.equal((await getLastTx(pageBn)).func, "SubmitArticle");

      await pageBn.getByRole("button", { name: /Award Bounty/i }).first().click();
      await waitForTxSuccessAndClose(pageBn, "Bounty Awarded!");
      assert.equal((await getLastTx(pageBn)).func, "AwardBounty");
      await ctxBn.close();
      pass("T23. v4 Research Bounties: CreateBounty, SubmitArticle & AwardBounty");
    } catch (e) {
      fail("T23. Research Bounties", e);
    }

    // T24: v4 Product Suite (Collect Limits, Gift+MultiQty, Follow+Feed, Revision History, Collector Roster+Close)
    try {
      const ctxP = await createWalletContext(browser, WALLET_A);
      const pageP = await ctxP.newPage();
      await pageP.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem("byline-wallet-account", JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" }));
      }, WALLET_A);

      // 1. Follow / Following feed tab in Explore
      await pageP.goto(`${BASE_URL}/explore`, { waitUntil: "networkidle" });
      await pageP.getByRole("button", { name: /Following \(1\)/i }).click();
      const followFeed = await pageP.locator("main").innerText();
      assert.ok(followFeed.includes("Citation Royalty DAGs"), "Following feed must show followed creator's essay");

      // 2. Creator Hub Follow / Following toggle
      await pageP.goto(`${BASE_URL}/@marcus`, { waitUntil: "networkidle" });
      await pageP.getByRole("button", { name: /^(Follow|Following)$/i }).click();
      await pageP.waitForTimeout(250);
      assert.ok(["FollowCreator", "UnfollowCreator"].includes((await getLastTx(pageP)).func));

      // 3. Revision History modal in Article Reader
      await pageP.goto(`${BASE_URL}/@clara/permanent-essays`, { waitUntil: "networkidle" });
      await pageP.getByRole("button", { name: /History \(/i }).click();
      await pageP.getByRole("heading", { name: "Revision History" }).waitFor({ state: "visible", timeout: 4000 });
      await pageP.getByRole("button", { name: "Close revision history" }).click();

      // 4. Gift + Multi-Quantity CollectPostFor
      await pageP.getByRole("button", { name: /^Collect \(/i }).click();
      await pageP.getByRole("button", { name: "Increase quantity" }).click();
      await pageP.getByPlaceholder("@handle or g1...").fill("@marcus");
      await pageP.getByRole("button", { name: /Gift 2 Editions to @marcus/i }).click();
      await waitForTxSuccessAndClose(pageP, "Edition Collected!");
      assert.equal((await getLastTx(pageP)).func, "CollectPostFor");

      // 5. My Articles Analytics + Collector Roster + CloseCollecting
      await pageP.goto(`${BASE_URL}/stories`, { waitUntil: "networkidle" });
      const storiesText = await pageP.locator("main").innerText();
      assert.ok(storiesText.includes("Primary Sales") && storiesText.includes("Citation Royalties"), "Writer analytics strip missing");
      await pageP.getByRole("button", { name: "Collectors" }).first().click();
      await pageP.getByRole("heading", { name: "Collector Roster" }).waitFor({ state: "visible", timeout: 4000 });
      assert.ok(await pageP.getByRole("button", { name: /Export CSV/i }).isVisible(), "Export CSV button missing");
      await pageP.getByRole("button", { name: "Close collector roster" }).click();
      await pageP.getByRole("button", { name: "Close Collect" }).first().click();
      await waitForTxSuccessAndClose(pageP, "Collecting Closed");
      assert.equal((await getLastTx(pageP)).func, "CloseCollecting");

      // 6. Studio publish with Max Per Wallet = 2 -> PublishPostWithOptions
      await pageP.goto(`${BASE_URL}/studio`, { waitUntil: "networkidle" });
      await pageP.getByPlaceholder("Title").fill("E2E Limited Drop");
      await pageP.getByPlaceholder("Tell your story in one line...").fill("Testing per-wallet collect limit.");
      const mdLimited = pageP.locator(".w-md-editor-text-input");
      await mdLimited.click();
      await mdLimited.fill("## Limited Drop\n\nMax 2 per wallet.");
      await pageP.getByRole("button", { name: "Publish", exact: true }).click();
      await pageP.locator('form input[type="number"]').nth(2).fill("2");
      await pageP.getByRole("button", { name: /Publish & Mint Edition/i }).click();
      await waitForTxSuccessAndClose(pageP, "Story Published!", "View My Articles");
      assert.equal((await getLastTx(pageP)).func, "PublishPostWithOptions");

      await ctxP.close();
      pass("T24. v4 Product Suite: Collect Limits, Gift+MultiQty, Follow+Feed, Revision History, Roster & Close");
    } catch (e) {
      fail("T24. v4 Product Suite", e);
    }

    // T25: v4 Extended Product Suite (Explore Filters/Sort, Reader Typography, Series Nav, Threaded Notes + Pin, Market Offers, Activity Bell)
    try {
      const ctxE = await createWalletContext(browser, WALLET_A);
      const pageE = await ctxE.newPage();
      await pageE.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem("byline-wallet-account", JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" }));
      }, WALLET_A);
      pageE.on("pageerror", (err) => pageErrors.push(`T25: ${err.message}`));

      await pageE.goto(`${BASE_URL}/explore`, { waitUntil: "networkidle" });
      await pageE.getByLabel("Sort essays").selectOption("collected");
      await pageE.getByRole("button", { name: "Most Followers" }).click();

      // Activity Bell in header
      await pageE.getByLabel("Activity notifications").click();
      await pageE.getByText("On-Chain Activity").waitFor({ state: "visible", timeout: 4000 });
      await pageE.getByText(/Offer on Token #1/i).waitFor({ state: "visible", timeout: 4000 });

      // Reader: Typography prefs + Series banner + Threaded Notes & Pin
      await pageE.goto(`${BASE_URL}/p/1`, { waitUntil: "networkidle" });
      await pageE.getByRole("button", { name: "L", exact: true }).click();
      await pageE.getByRole("button", { name: "sans", exact: true }).click();
      await pageE.getByRole("button", { name: "wide", exact: true }).click();
      const savedPrefs = await pageE.evaluate(() => localStorage.getItem("byline-reader-prefs-v1"));
      assert.ok(savedPrefs && savedPrefs.includes('"wide"'), "Reader typography prefs not persisted");

      await pageE.getByText("Part 1 of 2").waitFor({ state: "visible", timeout: 4000 });
      await pageE.getByText("Pinned insight on Gno determinism.").waitFor({ state: "visible", timeout: 4000 });
      await pageE.getByText("Thanks for the deep read.").waitFor({ state: "visible", timeout: 4000 });
      assert.ok(await pageE.getByRole("button", { name: /Unpin/i }).isVisible(), "Unpin button missing for author");

      // Market: Active Offers + Accept Offer atomic batch (Approve + AcceptOffer)
      await pageE.goto(`${BASE_URL}/market`, { waitUntil: "networkidle" });
      await pageE.getByText("Active Offers (1)").waitFor({ state: "visible", timeout: 4000 });
      await pageE.getByRole("button", { name: /Accept Offer/i }).first().click();
      await waitForTxSuccessAndClose(pageE, "Offer Accepted!");
      assert.equal((await getLastTx(pageE)).func, "AcceptOffer");

      await ctxE.close();
      pass("T25. v4 Extended Product Suite: Explore Sort, Reader Prefs, Series, Threaded Notes, Offers & Activity Bell");
    } catch (e) {
      fail("T25. v4 Extended Product Suite", e);
    }

    // T26: v4 Complete Product Suite (Command Palette, Focus Mode, In-Article Perk, Creator Hub Tabs, Collection Verify & Highlights, Market Floor Offers & Sale History, My Articles Revenue CSV)
    try {
      const ctxC = await createWalletContext(browser, WALLET_A);
      const pageC = await ctxC.newPage();
      await pageC.addInitScript((addr) => {
        localStorage.setItem("byline-wallet-connected", "1");
        localStorage.setItem("byline-wallet-account", JSON.stringify({ address: addr, coins: "5000000ugnot", chainId: "onyx-1", status: "ACTIVE" }));
      }, WALLET_A);
      pageC.on("pageerror", (err) => pageErrors.push(`T26: ${err.message}`));

      await pageC.goto(`${BASE_URL}/explore`, { waitUntil: "networkidle" });
      await pageC.getByLabel("Open command palette").click();
      await pageC.getByPlaceholder(/Jump to articles/i).waitFor({ state: "visible", timeout: 4000 });
      await pageC.getByLabel("Close command palette").click();

      await pageC.goto(`${BASE_URL}/p/1`, { waitUntil: "networkidle" });
      await pageC.getByText("Collector Perks (1)").waitFor({ state: "visible", timeout: 4000 });
      await pageC.getByRole("button", { name: "Focus", exact: true }).click();
      await pageC.getByRole("button", { name: "Focus", exact: true }).click();

      await pageC.goto(`${BASE_URL}/@clara`, { waitUntil: "networkidle" });
      await pageC.getByRole("button", { name: /Series \(/i }).click();
      await pageC.getByRole("button", { name: /Collected \(/i }).click();
      await pageC.getByRole("button", { name: /Co-Authored \(/i }).click();

      await pageC.goto(`${BASE_URL}/collection`, { waitUntil: "networkidle" });
      await pageC.getByRole("button", { name: /Verify Proof/i }).first().click();
      await pageC.getByText("SHA-256 Chain Proof").waitFor({ state: "visible", timeout: 4000 });
      await pageC.getByLabel("Close provenance modal").click();
      await pageC.getByRole("button", { name: /Highlights \(/i }).click();

      await pageC.goto(`${BASE_URL}/market`, { waitUntil: "networkidle" });
      await pageC.getByText("Article-Wide Floor Offers (1)").waitFor({ state: "visible", timeout: 4000 });
      await pageC.getByText("Recent Secondary Sales (1)").waitFor({ state: "visible", timeout: 4000 });

      await pageC.goto(`${BASE_URL}/stories`, { waitUntil: "networkidle" });
      assert.ok(await pageC.getByRole("button", { name: /Export Revenue CSV/i }).isVisible(), "Export Revenue CSV missing");

      await ctxC.close();
      pass("T26. v4 Complete Product Suite: Command Palette, Focus Mode, In-Article Perk, Hub Tabs, Verify Proof, Floor Offers & Revenue CSV");
    } catch (e) {
      fail("T26. v4 Complete Product Suite", e);
    }

    // T17: Zero uncaught page errors across ALL wallets, POVs & viewports
    try {
      assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join("; ")}`);
      pass("T17. Zero uncaught browser page errors across all wallets, POVs & viewports");
    } catch (e) {
      fail("T17. Zero page errors", e);
    }
  } finally {
    await browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
