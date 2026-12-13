import test from "node:test";
import assert from "node:assert/strict";
import { handleRpcMessage, TOOLS } from "./server.mjs";

test("MCP initialize and tools/list expose all 9 Byline v4 tools", async () => {
  const init = await handleRpcMessage({ jsonrpc: "2.0", id: 1, method: "initialize" });
  assert.equal(init.result.serverInfo.name, "byline-mcp");

  const list = await handleRpcMessage({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  assert.equal(list.result.tools.length, TOOLS.length);
  assert.equal(list.result.tools.length, 9);
  const names = list.result.tools.map((t) => t.name);
  assert.ok(names.includes("byline_list_market"));
  assert.ok(names.includes("byline_list_bounties"));
});

test("MCP tools/call byline_get_stats queries live onyx-1 hub", async () => {
  const res = await handleRpcMessage({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "byline_get_stats", arguments: {} },
  });
  const parsed = JSON.parse(res.result.content[0].text);
  assert.ok(parsed.creators >= 1, "expected live creators >= 1");
});
