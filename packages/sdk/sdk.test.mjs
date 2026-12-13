import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { BylineClient, formatGnot } from "./index.mjs";
import { startMockAbciServer } from "./test-mock-rpc.mjs";

let mockServer = null;
let client;

before(async () => {
  if (process.env.BYLINE_RPC_URL) {
    client = new BylineClient({ rpcUrl: process.env.BYLINE_RPC_URL });
  } else {
    mockServer = await startMockAbciServer();
    client = new BylineClient({ rpcUrl: mockServer.url });
  }
});

after(async () => {
  if (mockServer) {
    await mockServer.close();
  }
});

test("formatGnot formats integer and fractional amounts accurately", () => {
  assert.equal(formatGnot(0), "0 GNOT");
  assert.equal(formatGnot(1_000_000), "1 GNOT");
  assert.equal(formatGnot(1_500_000), "1.5 GNOT");
  assert.equal(formatGnot(50_000), "0.05 GNOT");
});

test("GetStatsJSON returns valid Byline v4 metrics", async () => {
  const stats = await client.getStats();
  assert.equal(typeof stats.creators, "number");
  assert.equal(typeof stats.posts, "number");
  assert.equal(typeof stats.editions, "number");
  assert.ok(stats.creators >= 1, "expected at least 1 creator");
  assert.ok(stats.posts >= 1, "expected at least 1 post");
});

test("VerifyEditionJSON returns valid provenance proof for token #1", async () => {
  const proof = await client.verifyEdition(1);
  assert.equal(proof.valid, true);
  assert.equal(proof.tokenId, 1);
  assert.equal(proof.mintedHash.length, 64);
  assert.equal(proof.chainHash.length, 64);
});

test("cross-realm perks, press, series, and market history queries succeed", async () => {
  const [perks, pubs, issues, series, sales] = await Promise.all([
    client.listPerks(),
    client.listPublications(),
    client.listIssues(),
    client.listSeries(),
    client.listSaleHistory(),
  ]);
  assert.ok(Array.isArray(perks));
  assert.ok(Array.isArray(pubs));
  assert.ok(Array.isArray(issues));
  assert.ok(Array.isArray(series));
  assert.ok(Array.isArray(sales));
});

test("buildRssXml generates valid RSS 2.0 feed for creator hub", async () => {
  const detail = await client.getCreator("clara");
  const xml = client.buildRssXml(detail.profile, detail.posts || []);
  assert.ok(xml.includes('<rss version="2.0">'));
  assert.ok(xml.includes("Clara Vance"));
});
