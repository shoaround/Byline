#!/usr/bin/env node
/**
 * @byline/mcp: Zero-dependency Model Context Protocol (MCP) stdio server
 * exposing 12 live Gno.land Byline v4 tools to AI agents.
 */
import readline from "node:readline";
import { pathToFileURL } from "node:url";
import { BylineClient } from "../sdk/index.mjs";

const client = new BylineClient();

export const TOOLS = [
  {
    name: "byline_get_stats",
    description: "Fetch live Byline v4 protocol metrics (creators, articles, GRC721 editions, tips, notes, volume) from Gno.land.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "byline_list_posts",
    description: "List published on-chain articles with prices, edition supply, citation IDs, and SHA-256 content hashes.",
    inputSchema: {
      type: "object",
      properties: { limit: { type: "number", description: "Max posts to return (default 20)" } },
    },
  },
  {
    name: "byline_get_post",
    description: "Fetch a full Markdown article, SHA-256 revision chain hash, citation royalties, and collector notes by postId.",
    inputSchema: {
      type: "object",
      properties: { postId: { type: "number", description: "Numeric post ID" } },
      required: ["postId"],
    },
  },
  {
    name: "byline_get_creator",
    description: "Inspect a creator's on-chain hub profile, verified links, earnings, and supporter wall tips by handle.",
    inputSchema: {
      type: "object",
      properties: { handle: { type: "string", description: "Creator handle without @" } },
      required: ["handle"],
    },
  },
  {
    name: "byline_verify_edition",
    description: "Cryptographically verify a GRC721 edition's SHA-256 provenance and revision hash chain on-chain.",
    inputSchema: {
      type: "object",
      properties: { tokenId: { type: "number", description: "GRC721 token ID" } },
      required: ["tokenId"],
    },
  },
  {
    name: "byline_list_publications",
    description: "List cross-realm Editorial Collectives and curated Issues from r/byline/v4/press.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "byline_list_perks",
    description: "List cross-realm collector-gated perks from r/byline/v4/perks.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "byline_list_market",
    description: "List active secondary market GRC721 edition listings and perpetual royalty stats from r/byline/v4/market.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "byline_list_bounties",
    description: "List escrowed research bounties and submissions from r/byline/v4/bounties.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "byline_list_series",
    description: "List multi-part editorial series on Byline v4 (optionally filtered by authorHandle).",
    inputSchema: {
      type: "object",
      properties: { authorHandle: { type: "string", description: "Optional creator handle without @" } },
    },
  },
  {
    name: "byline_get_creator_rss",
    description: "Generate a valid RSS 2.0 XML feed for any creator hub on Byline v4.",
    inputSchema: {
      type: "object",
      properties: { handle: { type: "string", description: "Creator handle without @" } },
      required: ["handle"],
    },
  },
  {
    name: "byline_get_post_collectors",
    description: "Fetch the on-chain collector roster for an article by postId.",
    inputSchema: {
      type: "object",
      properties: { postId: { type: "number", description: "Numeric post ID" } },
      required: ["postId"],
    },
  },
];

export async function handleToolCall(name, args = {}) {
  switch (name) {
    case "byline_get_stats":
      return client.getStats();
    case "byline_list_posts":
      return client.listPosts(args.limit ?? 20);
    case "byline_get_post": {
      const [post, notes] = await Promise.all([
        client.getPost(args.postId),
        client.getPostNotes(args.postId),
      ]);
      return { post, notes };
    }
    case "byline_get_creator": {
      const [profile, tips, members, followers] = await Promise.all([
        client.getProfile(args.handle),
        client.getCreatorTips(args.handle),
        client.getCreatorMembers(args.handle).catch(() => []),
        client.getFollowers(args.handle).catch(() => []),
      ]);
      return { profile, tips, members, followers };
    }
    case "byline_verify_edition":
      return client.verifyEdition(args.tokenId);
    case "byline_list_publications": {
      const [publications, issues] = await Promise.all([
        client.listPublications(),
        client.listIssues(),
      ]);
      return { publications, issues };
    }
    case "byline_list_perks":
      return client.listPerks();
    case "byline_list_market": {
      const [stats, listings, offers, postOffers, saleHistory] = await Promise.all([
        client.getMarketStats(),
        client.listMarketListings(),
        client.listMarketOffers(0).catch(() => []),
        client.listPostOffers(0).catch(() => []),
        client.listSaleHistory(0, 30).catch(() => []),
      ]);
      return { stats, listings, offers, postOffers, saleHistory };
    }
    case "byline_list_bounties": {
      const [stats, bounties] = await Promise.all([
        client.getBountyStats(),
        client.listBounties(),
      ]);
      return { stats, bounties };
    }
    case "byline_list_series":
      return client.listSeries(args.authorHandle || "", 50, 0);
    case "byline_get_creator_rss": {
      const detail = await client.getCreator(args.handle);
      return client.buildRssXml(detail.profile, detail.posts || []);
    }
    case "byline_get_post_collectors":
      return client.getPostCollectors(args.postId);
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export async function handleRpcMessage(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "byline-mcp", version: "4.0.0" },
      },
    };
  }
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  }
  if (method === "tools/call") {
    const data = await handleToolCall(params?.name, params?.arguments || {});
    return {
      jsonrpc: "2.0",
      id,
      result: {
        content: [{ type: "text", text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }],
      },
    };
  }
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false });
  rl.on("line", async (line) => {
    if (!line.trim()) return;
    try {
      const req = JSON.parse(line);
      if (req.id === undefined) return; // Notification
      const res = await handleRpcMessage(req);
      process.stdout.write(JSON.stringify(res) + "\n");
    } catch (err) {
      process.stdout.write(
        JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32603, message: err.message } }) + "\n"
      );
    }
  });
}
