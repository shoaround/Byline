#!/usr/bin/env node
/**
 * Byline CLI: Publish Markdown essays, inspect Citation Royalties, and verify
 * GRC721 SHA-256 provenance directly on Gno.land.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { BylineClient, DEFAULT_CONFIG, formatGnot } from "../../sdk/index.mjs";

const client = new BylineClient({
  rpcUrl: process.env.BYLINE_RPC_URL || process.env.BYLINE_RPC || DEFAULT_CONFIG.rpcUrl,
  hubPath: process.env.BYLINE_HUB_PATH || DEFAULT_CONFIG.hubPath,
  pressPath: process.env.BYLINE_PRESS_PATH || DEFAULT_CONFIG.pressPath,
  perksPath: process.env.BYLINE_PERKS_PATH || DEFAULT_CONFIG.perksPath,
  marketPath: process.env.BYLINE_MARKET_PATH || DEFAULT_CONFIG.marketPath,
  bountiesPath: process.env.BYLINE_BOUNTIES_PATH || DEFAULT_CONFIG.bountiesPath,
});
const args = process.argv.slice(2);
const cmd = args[0];

function parseFrontmatter(raw) {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return { meta: {}, content: raw };
  const meta = {};
  for (const line of m[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const k = line.slice(0, idx).trim().toLowerCase();
    const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (k) meta[k] = v;
  }
  return { meta, content: m[2].trim() };
}

function usage() {
  console.log(`Byline CLI v4 (Gno.land)

Usage:
  byline stats                     Show live Byline v4 protocol metrics
  byline posts [limit]             List published on-chain articles
  byline rss <@handle>             Output RSS 2.0 XML feed for a creator hub
  byline verify <tokenId>          Verify GRC721 edition SHA-256 & revision hash chain
  byline press                     List Editorial Collectives & curated Issues
  byline perks                     List cross-realm collector-gated Perks
  byline publish <file.md>         Publish a local Markdown file (supports YAML frontmatter)
    --slug <slug>                  Article URL slug (or frontmatter slug)
    --price <gnot>                 Edition price in GNOT (default: 0)
    --supply <n>                   Max edition supply, 0 = open (default: 0)
    --tags <csv>                   Comma-separated tags (default: essay)
    --cite <ids>                   Comma-separated cited post IDs (optional)
    --citation-bps <bps>           Citation royalty bps 0..2000 (default: 1000)
    --key <gnokey-name>            Local gnokey account name (default: user-onyx)
    --dry-run                      Compute SHA-256 hash & print gnokey command without broadcasting
`);
}

function getFlag(name, fallback = "") {
  const idx = args.indexOf(name);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return fallback;
}

async function main() {
  if (!cmd || cmd === "-h" || cmd === "--help") {
    usage();
    return;
  }

  if (cmd === "stats") {
    const s = await client.getStats();
    console.log(`Byline v4 Live Stats (${process.env.BYLINE_CHAIN_ID || "gnoland-1"})`);
    console.log("-----------------------------");
    console.log(`Creators : ${s.creators}`);
    console.log(`Articles : ${s.posts}`);
    console.log(`Editions : ${s.editions}`);
    console.log(`Tips     : ${s.tips}`);
    console.log(`Notes    : ${s.notes}`);
    console.log(`Volume   : ${formatGnot(s.totalVolumeUgnot)}`);
    return;
  }

  if (cmd === "posts") {
    const limit = Number(args[1] || 20);
    const posts = await client.listPosts(limit);
    for (const p of posts) {
      const price = p.priceUgnot > 0 ? formatGnot(p.priceUgnot) : "Free";
      console.log(`#${p.id}  ${p.title} (@${p.authorHandle})  [${price} | ${p.mintedCount} collected | ${p.citedPostIds.length} citations | sha256:${p.contentHash.slice(0, 12)}]`);
    }
    return;
  }

  if (cmd === "verify") {
    const tokenId = Number(args[1]);
    if (!tokenId) {
      console.error("Error: provide a numeric tokenId (e.g. byline verify 1)");
      process.exit(1);
    }
    const proof = await client.verifyEdition(tokenId);
    console.log(JSON.stringify(proof, null, 2));
    process.exitCode = proof.valid ? 0 : 1;
    return;
  }

  if (cmd === "press") {
    const [pubs, issues] = await Promise.all([client.listPublications(), client.listIssues()]);
    console.log("Publications:", JSON.stringify(pubs, null, 2));
    console.log("Issues:", JSON.stringify(issues, null, 2));
    return;
  }

  if (cmd === "perks") {
    const perks = await client.listPerks();
    console.log(JSON.stringify(perks, null, 2));
    return;
  }

  if (cmd === "rss") {
    const handle = String(args[1] || "").replace(/^@+/, "").trim().toLowerCase();
    if (!handle) {
      console.error("Error: provide a creator handle (e.g. byline rss clara)");
      process.exit(1);
    }
    const detail = await client.getCreator(handle);
    if (!detail || !detail.profile) {
      console.error(`Creator @${handle} not found`);
      process.exit(1);
    }
    console.log(client.buildRssXml(detail.profile, detail.posts || []));
    return;
  }

  if (cmd === "publish") {
    const file = args[1];
    if (!file || !fs.existsSync(file)) {
      console.error("Error: provide a valid Markdown file path");
      process.exit(1);
    }
    const rawFile = fs.readFileSync(file, "utf8").trim();
    const { meta, content } = parseFrontmatter(rawFile);
    const lines = content.split(/\r?\n/);
    const title = meta.title || lines[0].replace(/^#\s+/, "").trim() || path.basename(file, ".md");
    const body = meta.title ? content : lines.slice(1).join("\n").trim() || content;
    const summary = meta.summary || body.replace(/[#>*_`]/g, "").slice(0, 180).trim();
    const slug = getFlag("--slug", meta.slug || path.basename(file, ".md").toLowerCase().replace(/[^a-z0-9-]+/g, "-"));
    const priceUgnot = Math.round(Number(getFlag("--price", meta.price || "0")) * 1_000_000);
    const maxSupply = Number(getFlag("--supply", meta.supply || "0"));
    const tags = getFlag("--tags", meta.tags || "essay");
    const cite = getFlag("--cite", "");
    const citationBps = Number(getFlag("--citation-bps", cite ? "1000" : "0"));
    const key = getFlag("--key", "user-onyx");
    const dryRun = args.includes("--dry-run");

    const author = getFlag("--author", "clara");
    const canonical =
      `byline:v3:article\n` +
      `author:${Buffer.byteLength(author, "utf8")}:${author}\n` +
      `title:${Buffer.byteLength(title, "utf8")}:${title}\n` +
      `summary:${Buffer.byteLength(summary, "utf8")}:${summary}\n` +
      `body:${Buffer.byteLength(body, "utf8")}:${body}\n`;
    const localSha = crypto.createHash("sha256").update(canonical).digest("hex");
    console.log(`Title      : ${title}`);
    console.log(`Slug       : ${slug}`);
    console.log(`Price      : ${formatGnot(priceUgnot)} (${priceUgnot} ugnot)`);
    console.log(`Citations  : ${cite || "(auto-detect from body)"}`);
    console.log(`Local Hash : ${localSha}`);

    const fn = cite ? "PublishPostWithCitations" : "PublishPost";
    const callArgs = [
      "maketx", "call",
      "-pkgpath", process.env.BYLINE_HUB_PATH || DEFAULT_CONFIG.hubPath,
      "-func", fn,
      "-gas-fee", "1000000ugnot",
      "-gas-wanted", "15000000",
      "-broadcast",
      "-chainid", process.env.BYLINE_CHAIN_ID || "gnoland-1",
      "-remote", process.env.BYLINE_RPC_URL || process.env.BYLINE_RPC || DEFAULT_CONFIG.rpcUrl,
      `-args=${slug}`,
      `-args=${title}`,
      `-args=${summary}`,
      `-args=${body}`,
      `-args=${tags}`,
      `-args=${priceUgnot}`,
      `-args=${maxSupply}`,
      "-args=",
      "-args=0",
    ];
    if (cite) {
      callArgs.push(`-args=${cite}`, `-args=${citationBps}`);
    }
    callArgs.push(key);

    if (dryRun) {
      console.log("\n[dry-run] gnokey " + callArgs.join(" "));
      return;
    }
    const res = spawnSync("gnokey", callArgs, { stdio: "inherit" });
    process.exit(res.status ?? 1);
  }

  console.error(`Unknown command: ${cmd}`);
  usage();
  process.exit(1);
}

main().catch((err) => {
  console.error("Byline CLI error:", err.message);
  process.exit(1);
});
