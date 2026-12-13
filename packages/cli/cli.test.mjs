import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { startMockAbciServer } from "../sdk/test-mock-rpc.mjs";

const execFileAsync = promisify(execFile);
const CLI_PATH = path.resolve(import.meta.dirname, "bin/byline.mjs");

let mockServer = null;
let rpcUrl = process.env.BYLINE_RPC_URL || "";

before(async () => {
  if (!rpcUrl) {
    mockServer = await startMockAbciServer();
    rpcUrl = mockServer.url;
  }
});

after(async () => {
  if (mockServer) {
    await mockServer.close();
  }
});

async function runCli(args) {
  const { stdout } = await execFileAsync(process.execPath, [CLI_PATH, ...args], {
    env: { ...process.env, BYLINE_RPC_URL: rpcUrl, BYLINE_CHAIN_ID: "gnoland-1" },
    encoding: "utf8",
  });
  return stdout;
}

test("byline stats prints live v4 metrics", async () => {
  const out = await runCli(["stats"]);
  assert.ok(out.includes("Byline v4 Live Stats (gnoland-1)"));
  assert.ok(out.includes("Creators :"));
});

test("byline posts prints published articles", async () => {
  const out = await runCli(["posts"]);
  assert.ok(out.includes("#1"));
  assert.ok(out.includes("@clara"));
});

test("byline rss clara prints valid RSS 2.0 XML", async () => {
  const out = await runCli(["rss", "clara"]);
  assert.ok(out.includes('<rss version="2.0">'));
});

test("byline verify 1 returns valid SHA-256 provenance proof", async () => {
  const out = await runCli(["verify", "1"]);
  const parsed = JSON.parse(out);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.tokenId, 1);
});
