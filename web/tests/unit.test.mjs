import assert from "node:assert/strict";
import test from "node:test";

// Pure logic mirrors of src/lib/drafts.ts, src/lib/bookmarks.ts, src/components/MarkdownView.tsx, and src/lib/gno.ts
// Verified directly with Node's native test runner (zero external test framework overhead).

function parseImportedMarkdown(raw) {
  const normalized = raw.replace(/\r\n/g, "\n").trim();
  const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (fmMatch) {
    const fm = fmMatch[1];
    const body = fmMatch[2].trim();
    const getField = (key) => {
      const m = fm.match(new RegExp(`^${key}:\\s*(.+)$`, "m"));
      if (!m) return undefined;
      return m[1].trim().replace(/^["']|["']$/g, "").replace(/^\[|\]$/g, "");
    };
    return {
      title: getField("title"),
      summary: getField("summary"),
      tags: getField("tags"),
      body,
    };
  }
  const h1Match = normalized.match(/^#\s+(.+)\n+([\s\S]*)$/);
  if (h1Match) {
    return { title: h1Match[1].trim(), body: h1Match[2].trim() };
  }
  return { body: normalized };
}

function extractMarkdownHeadings(content) {
  const headings = [];
  const blocks = content.split(/\n\n+/);
  blocks.forEach((block, idx) => {
    const trimmed = block.trim();
    if (trimmed.startsWith("### ")) {
      headings.push({ id: `sec-${idx}`, level: 3, text: trimmed.slice(4).trim() });
    } else if (trimmed.startsWith("## ")) {
      headings.push({ id: `sec-${idx}`, level: 2, text: trimmed.slice(3).trim() });
    } else if (trimmed.startsWith("# ")) {
      headings.push({ id: `sec-${idx}`, level: 1, text: trimmed.slice(2).trim() });
    }
  });
  return headings;
}

function formatGnot(ugnot) {
  if (!ugnot || ugnot <= 0) return "0 GNOT";
  const whole = Math.floor(ugnot / 1_000_000);
  const frac = ugnot % 1_000_000;
  if (frac === 0) return `${whole} GNOT`;
  const fracStr = String(frac).padStart(6, "0").replace(/0+$/, "");
  return `${whole}.${fracStr} GNOT`;
}

test("parseImportedMarkdown extracts YAML frontmatter title, summary, tags, and body", () => {
  const md = `---
title: "Permanent Essays"
summary: "On-chain writing on Gno"
tags: [gno, web3]
---

## Section One

Body paragraph here.`;
  const res = parseImportedMarkdown(md);
  assert.equal(res.title, "Permanent Essays");
  assert.equal(res.summary, "On-chain writing on Gno");
  assert.equal(res.tags, "gno, web3");
  assert.equal(res.body, "## Section One\n\nBody paragraph here.");
});

test("parseImportedMarkdown falls back to leading H1 when no frontmatter exists", () => {
  const res = parseImportedMarkdown("# Hello World\n\nFirst paragraph.");
  assert.equal(res.title, "Hello World");
  assert.equal(res.body, "First paragraph.");
});

test("extractMarkdownHeadings extracts H1/H2/H3 with stable sec-idx anchors", () => {
  const content = "## Intro\n\nSome text.\n\n### Deep Dive\n\nMore text.\n\n## Conclusion";
  const headings = extractMarkdownHeadings(content);
  assert.deepEqual(headings, [
    { id: "sec-0", level: 2, text: "Intro" },
    { id: "sec-2", level: 3, text: "Deep Dive" },
    { id: "sec-4", level: 2, text: "Conclusion" },
  ]);
});

test("formatGnot formats integer and fractional ugnot accurately", () => {
  assert.equal(formatGnot(0), "0 GNOT");
  assert.equal(formatGnot(100_000), "0.1 GNOT");
  assert.equal(formatGnot(1_000_000), "1 GNOT");
  assert.equal(formatGnot(1_250_000), "1.25 GNOT");
});

test("live onyx-1 ABCI RPC returns valid JSON for hub, press, and perks realms", async () => {
  const queryEval = async (realmPath, expr) => {
    const full = `${realmPath}.${expr}`;
    const hex = Buffer.from(full, "utf8").toString("hex");
    const url = `https://rpc.onyx.testnets.gno.land/abci_query?path=%22vm/qeval%22&data=0x${hex}`;
    const r = await fetch(url);
    assert.equal(r.status, 200, `RPC HTTP status for ${full}`);
    const j = await r.json();
    const b64 = j?.result?.response?.ResponseBase?.Data;
    assert.ok(b64, `Empty ABCI data for ${full}`);
    const decoded = Buffer.from(b64, "base64").toString("utf8").trim();
    const m = decoded.match(/^\(([\s\S]*)\s+string\)$/);
    assert.ok(m, `Unexpected gno eval wrapper: ${decoded.slice(0, 60)}`);
    return JSON.parse(JSON.parse(m[1]));
  };

  const HUB = "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub";
  const PRESS = "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/press";
  const PERKS = "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/perks";

  const [creators, posts, issues, perks] = await Promise.all([
    queryEval(HUB, "ListCreatorsJSON()"),
    queryEval(HUB, "ListPostsJSON(24)"),
    queryEval(PRESS, "GetIssuesJSON()"),
    queryEval(PERKS, "GetPerksJSON()"),
  ]);

  assert.ok(Array.isArray(creators) && creators.length >= 1, "onyx-1 hub must have live creators");
  assert.ok(Array.isArray(posts) && posts.length >= 1, "onyx-1 hub must have live posts");
  assert.ok(Array.isArray(issues), "onyx-1 press must return issues array");
  assert.ok(Array.isArray(perks), "onyx-1 perks must return perks array");
});
