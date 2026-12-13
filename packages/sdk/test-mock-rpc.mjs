import http from "node:http";

const SAMPLE_HASH_A = "a".repeat(64);
const SAMPLE_HASH_B = "b".repeat(64);
const CLARA_ADDR = "g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38";

const SAMPLE_POSTS = [
  {
    id: 1,
    slug: "permanent-essays-on-deterministic-state-machines",
    authorHandle: "clara",
    authorAddr: CLARA_ADDR,
    title: "Permanent Essays on Deterministic State Machines",
    summary: "Why permanent Markdown publishing belongs on deterministic state machines.",
    body: "## Deterministic Publishing\n\nOn-chain publishing with SHA-256 provenance.",
    tags: ["gno", "publishing"],
    priceUgnot: 1_000_000,
    maxSupply: 50,
    mintedCount: 1,
    citedPostIds: [],
    citationBps: 0,
    contentHash: SAMPLE_HASH_A,
    chainHash: SAMPLE_HASH_B,
    version: 2,
    createdUnix: 1734000000,
  },
];

const FIXTURES = {
  GetStatsJSON: {
    creators: 3,
    posts: 4,
    editions: 2,
    tips: 2,
    notes: 2,
    totalVolumeUgnot: 2_500_000,
  },
  ListPostsJSON: SAMPLE_POSTS,
  GetCreatorPostsJSON: SAMPLE_POSTS,
  GetPostJSON: {
    post: SAMPLE_POSTS[0],
    revisions: [
      { version: 1, contentHash: SAMPLE_HASH_A, chainHash: SAMPLE_HASH_A },
      { version: 2, contentHash: SAMPLE_HASH_A, chainHash: SAMPLE_HASH_B },
    ],
    notes: [],
  },
  VerifyEditionJSON: {
    valid: true,
    tokenId: 1,
    postId: 1,
    editionNum: 1,
    mintedHash: SAMPLE_HASH_A,
    chainHash: SAMPLE_HASH_B,
    version: 2,
  },
  GetProfileJSON: {
    handle: "clara",
    owner: CLARA_ADDR,
    displayName: "Clara Vance",
    bio: "Independent researcher and essayist on deterministic systems.",
    links: [{ label: "Site", url: "https://aethereal.top" }],
    followerCount: 1,
    memberCount: 1,
  },
  ListSeriesJSON: [
    {
      id: 1,
      slug: "deterministic-media",
      title: "Deterministic Media",
      description: "Multi-part essays on on-chain publishing.",
      authorHandle: "clara",
      postIds: [1, 4],
    },
  ],
  GetPostCollectorsJSON: [{ collector: CLARA_ADDR, count: 1 }],
  GetPerksJSON: [{ id: 1, postId: 1, title: "Reader Archive", claimedCount: 1 }],
  GetPublicationsJSON: [{ id: 1, slug: "byline-quarterly", title: "Byline Quarterly", curator: CLARA_ADDR }],
  GetIssuesJSON: [{ id: 1, pubSlug: "byline-quarterly", title: "Issue 01", priceUgnot: 1_000_000, postIds: [1] }],
  GetListingsJSON: [{ tokenId: 1, postId: 1, seller: CLARA_ADDR, priceUgnot: 1_200_000, active: true }],
  GetMarketStatsJSON: { activeListings: 1, completedSales: 1, totalVolumeUgnot: 1_000_000, totalRoyaltiesUgnot: 100_000 },
  GetOffersJSON: [{ id: 1, tokenId: 1, bidder: CLARA_ADDR, amountUgnot: 900_000, active: true }],
  GetPostOffersJSON: [{ id: 1, postId: 1, bidder: CLARA_ADDR, amountUgnot: 850_000, active: true }],
  GetSaleHistoryJSON: [{ tokenId: 1, postId: 1, priceUgnot: 1_000_000, royaltyUgnot: 100_000, seller: CLARA_ADDR, buyer: CLARA_ADDR }],
  GetBountiesJSON: [{ id: 1, title: "Deterministic Storage Economics", rewardUgnot: 5_000_000, status: "open" }],
  GetBountyStatsJSON: { totalBounties: 1, openBounties: 1, totalAwardedUgnot: 0 },
};

function encodeGnoStringResponse(payload) {
  const gnoLit = `(${JSON.stringify(JSON.stringify(payload))} string)`;
  return {
    jsonrpc: "2.0",
    id: 1,
    result: {
      response: {
        ResponseBase: {
          Data: Buffer.from(gnoLit, "utf8").toString("base64"),
        },
      },
    },
  };
}

export async function startMockAbciServer() {
  const server = http.createServer((req, res) => {
    const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
    if (!reqUrl.pathname.endsWith("/abci_query")) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const hexParam = (reqUrl.searchParams.get("data") || "").replace(/^0x/i, "");
    const exprStr = Buffer.from(hexParam, "hex").toString("utf8");
    const fnMatch = exprStr.match(/\.([A-Za-z0-9_]+)\(/);
    const fnName = fnMatch ? fnMatch[1] : "";
    const payload = FIXTURES[fnName] ?? {};
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(encodeGnoStringResponse(payload)));
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}
