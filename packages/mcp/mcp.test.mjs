import test from "node:test";
import assert from "node:assert/strict";
import { handleRpcMessage, TOOLS } from "./server.mjs";

test("MCP initialize and tools/list expose all 12 Byline v4 tools", async () => {
  const init = await handleRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(init.result.serverInfo.name, "byline-mcp");

  const list = await handleRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, TOOLS.length);
  assert.equal(list.result.tools.length, 12);
  const names = list.result.tools.map((t) => t.name);
  assert.ok(names.includes("byline_list_market"));
  assert.ok(names.includes("byline_list_bounties"));
  assert.ok(names.includes("byline_list_series"));
  assert.ok(names.includes("byline_get_creator_rss"));
  assert.ok(names.includes("byline_get_post_collectors"));
});

test("MCP tools/call queries live Byline v4 hub, series, market, and RSS", async () => {
  const statsRes = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "byline_get_stats", arguments: {} },
  });
  const stats = JSON.parse(statsRes.result.content[0].text);
  assert.ok(stats.creators >= 1, "expected live creators >= 1");

  const seriesRes = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "byline_list_series", arguments: {} },
  });
  const series = JSON.parse(seriesRes.result.content[0].text);
  assert.ok(Array.isArray(series) && series.length >= 1, "expected live series >= 1");

  const mktRes = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "byline_list_market", arguments: {} },
  });
  const mkt = JSON.parse(mktRes.result.content[0].text);
  assert.ok(Array.isArray(mkt.listings) && Array.isArray(mkt.postOffers) && Array.isArray(mkt.saleHistory));

  const rssRes = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: { name: "byline_get_creator_rss", arguments: { handle: "clara" } },
  });
  const rssText = rssRes.result.content[0].text;
  assert.ok(rssText.includes('<rss version="2.0">'), "expected valid RSS XML");
});
