import test from "node:test";
import assert from "node:assert/strict";
import { BylineClient, formatGnot } from "./index.mjs";

const client = new BylineClient();

test("formatGnot formats integer and fractional amounts accurately", () => {
  assert.equal(formatGnot(0), "0 GNOT");
  assert.equal(formatGnot(1_000_000), "1 GNOT");
  assert.equal(formatGnot(1_500_000), "1.5 GNOT");
  assert.equal(formatGnot(50_000), "0.05 GNOT");
});

test("live onyx-1 GetStatsJSON returns valid Byline v3 metrics", async () => {
  const stats = await client.getStats();
  assert.equal(typeof stats.creators, "number");
  assert.equal(typeof stats.posts, "number");
  assert.equal(typeof stats.editions, "number");
  assert.ok(stats.creators >= 1, "expected at least 1 live creator on onyx-1");
  assert.ok(stats.posts >= 1, "expected at least 1 live post on onyx-1");
});

test("live onyx-1 VerifyEditionJSON returns valid provenance proof for token #1", async () => {
  const proof = await client.verifyEdition(1);
  assert.equal(proof.valid, true);
  assert.equal(proof.tokenId, 1);
  assert.equal(proof.mintedHash.length, 64);
  assert.equal(proof.chainHash.length, 64);
});

test("live onyx-1 cross-realm perks and press queries succeed", async () => {
  const perks = await client.listPerks();
  const pubs = await client.listPublications();
  const issues = await client.listIssues();
  assert.ok(Array.isArray(perks));
  assert.ok(Array.isArray(pubs));
  assert.ok(Array.isArray(issues));
});
