#!/usr/bin/env node
/**
 * Byline CLI — Publish Markdown essays, inspect Citation Royalties, and verify
 * GRC721 SHA-256 provenance directly on Gno.land (onyx-1).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { BylineClient, DEFAULT_CONFIG, formatGnot } from "../../sdk/index.mjs";

const client = new BylineClient();
const args = process.argv.slice(2);
const cmd = args[0];

function usage() {
  console.log(`Byline CLI v3 (Gno.land onyx-1)

Usage:
  byline stats                     Show live Byline v3 protocol metrics
  byline posts [limit]             List published on-chain articles
  byline verify <tokenId>          Verify GRC721 edition SHA-256 & revision hash chain
  byline press                     List Editorial Collectives & curated Issues
  byline perks                     List cross-realm collector-gated Perks
  byline publish <file.md>         Publish a local Markdown file via gnokey
    --slug <slug>                  Article URL slug (required)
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
    console.log("Byline v3 Live Stats (onyx-1)");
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

  if (cmd === "publish") {
    const file = args[1];
    if (!file || !fs.existsSync(file)) {
      console.error("Error: provide a valid Markdown file path");
      process.exit(1);
    }
    const raw = fs.readFileSync(file, "utf8").trim();
    const lines = raw.split(/\r?\n/);
    const title = lines[0].replace(/^#\s+/, "").trim() || path.basename(file, ".md");
    const body = lines.slice(1).join("\n").trim() || raw;
    const summary = body.replace(/[#>*_`]/g, "").slice(0, 180).trim();
    const slug = getFlag("--slug", path.basename(file, ".md").toLowerCase().replace(/[^a-z0-9-]+/g, "-"));
    const priceUgnot = Math.round(Number(getFlag("--price", "0")) * 1_000_000);
    const maxSupply = Number(getFlag("--supply", "0"));
    const tags = getFlag("--tags", "essay");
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
      "-pkgpath", DEFAULT_CONFIG.hubPath,
      "-func", fn,
      "-gas-fee", "1000000ugnot",
      "-gas-wanted", "15000000",
      "-broadcast",
      "-chainid", "onyx-1",
      "-remote", DEFAULT_CONFIG.rpcUrl,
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
