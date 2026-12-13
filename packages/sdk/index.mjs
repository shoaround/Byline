/**
 * @byline/sdk - Zero-dependency client for Byline v4 on Gno.land.
 * Queries r/byline/v4/hub, r/byline/v4/perks, and r/byline/v4/press over Tendermint ABCI JSON-RPC.
 */

const NS = process.env.BYLINE_NAMESPACE || "g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38";

export const DEFAULT_CONFIG = {
  rpcUrl: process.env.BYLINE_RPC_URL || process.env.BYLINE_RPC || "https://rpc.onyx.testnets.gno.land:443",
  namespace: NS,
  hubPath: process.env.BYLINE_HUB_PATH || `gno.land/r/${NS}/byline/v4/hub`,
  perksPath: process.env.BYLINE_PERKS_PATH || `gno.land/r/${NS}/byline/v4/perks`,
  pressPath: process.env.BYLINE_PRESS_PATH || `gno.land/r/${NS}/byline/v4/press`,
  marketPath: process.env.BYLINE_MARKET_PATH || `gno.land/r/${NS}/byline/v4/market`,
  bountiesPath: process.env.BYLINE_BOUNTIES_PATH || `gno.land/r/${NS}/byline/v4/bounties`,
  gnowebUrl: process.env.BYLINE_GNOWEB_URL || "https://onyx.testnets.gno.land",
};

function toHex(str) {
  return Buffer.from(str, "utf8").toString("hex");
}

function unquoteGnoString(raw) {
  const trimmed = raw.trim();
  const match = trimmed.match(/^\(([\s\S]*)\s+string\)$/);
  const inner = match ? match[1].trim() : trimmed;
  if (inner.startsWith('"') && inner.endsWith('"')) {
    try {
      return JSON.parse(inner);
    } catch {
      return inner.slice(1, -1);
    }
  }
  return inner;
}

export class BylineClient {
  constructor(config = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  async abciQuery(path, dataStr) {
    const url = `${this.config.rpcUrl}/abci_query?path="${encodeURIComponent(path)}"&data=0x${toHex(dataStr)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      throw new Error(`RPC HTTP ${res.status}`);
    }
    const payload = await res.json();
    const resp = payload?.result?.response;
    if (!resp) {
      throw new Error("Malformed ABCI response");
    }
    if (resp.ResponseBase?.Error) {
      throw new Error(resp.ResponseBase.Log || "GnoVM ABCI query error");
    }
    const b64 = resp.ResponseBase?.Data || resp.Value || "";
    return b64 ? Buffer.from(b64, "base64").toString("utf8") : "";
  }

  async qeval(pkgPath, expr) {
    const raw = await this.abciQuery("vm/qeval", `${pkgPath}.${expr}`);
    return unquoteGnoString(raw);
  }

  async qrender(pkgPath, renderPath = "") {
    return this.abciQuery("vm/qrender", `${pkgPath}:${renderPath}`);
  }

  async getStats() {
    return JSON.parse(await this.qeval(this.config.hubPath, "GetStatsJSON()"));
  }

  async listCreators() {
    return JSON.parse(await this.qeval(this.config.hubPath, "ListCreatorsJSON()"));
  }

  async getProfile(handle) {
    const safe = JSON.stringify(handle);
    return JSON.parse(await this.qeval(this.config.hubPath, `GetProfileJSON(${safe})`));
  }

  async getCreator(handle) {
    const safe = JSON.stringify(handle);
    const [profile, posts] = await Promise.all([
      this.getProfile(handle),
      JSON.parse(await this.qeval(this.config.hubPath, `GetCreatorPostsJSON(${safe})`)),
    ]);
    return { profile, posts };
  }

  async listPosts(limit = 20) {
    return JSON.parse(await this.qeval(this.config.hubPath, `ListPostsJSON(${Number(limit)})`));
  }

  async getPost(postId) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetPostJSON(${Number(postId)})`));
  }

  async getPostNotes(postId) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetPostNotesJSON(${Number(postId)})`));
  }

  async getCreatorTips(handle) {
    const safe = JSON.stringify(handle);
    return JSON.parse(await this.qeval(this.config.hubPath, `GetCreatorTipsJSON(${safe})`));
  }

  async getCollectorEditions(address) {
    const safe = JSON.stringify(address);
    return JSON.parse(await this.qeval(this.config.hubPath, `GetCollectorEditionsJSON(${safe})`));
  }

  async verifyEdition(tokenId) {
    return JSON.parse(await this.qeval(this.config.hubPath, `VerifyEditionJSON(${Number(tokenId)})`));
  }

  async getEditionSvg(tokenId) {
    return this.qeval(this.config.hubPath, `GetEditionSVG(${Number(tokenId)})`);
  }

  async getCitationGraphSvg(postId) {
    return this.qeval(this.config.hubPath, `GetCitationGraphSVG(${Number(postId)})`);
  }

  async listPerks() {
    return JSON.parse(await this.qeval(this.config.perksPath, "GetPerksJSON()"));
  }

  async listPublications() {
    return JSON.parse(await this.qeval(this.config.pressPath, "GetPublicationsJSON()"));
  }

  async listIssues() {
    return JSON.parse(await this.qeval(this.config.pressPath, "GetIssuesJSON()"));
  }

  async renderHub(path = "") {
    return this.qrender(this.config.hubPath, path);
  }

  async getEditionMetadataURI(tokenId) {
    return this.qeval(this.config.hubPath, `TokenURIOf(${JSON.stringify(String(tokenId))})`);
  }

  async listMarketListings() {
    return JSON.parse(await this.qeval(this.config.marketPath, "GetListingsJSON()"));
  }

  async getMarketStats() {
    return JSON.parse(await this.qeval(this.config.marketPath, "GetMarketStatsJSON()"));
  }

  async listBounties() {
    return JSON.parse(await this.qeval(this.config.bountiesPath, "GetBountiesJSON()"));
  }

  async getBountyStats() {
    return JSON.parse(await this.qeval(this.config.bountiesPath, "GetBountyStatsJSON()"));
  }

  async getFollowing(addr) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetFollowingHandlesJSON(${JSON.stringify(addr)})`));
  }

  async getPostCollectors(postId) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetPostCollectorsJSON(${Number(postId)})`));
  }

  async listSeries(authorHandle = "", limit = 50, offset = 0) {
    return JSON.parse(
      await this.qeval(
        this.config.hubPath,
        `ListSeriesJSON(${JSON.stringify(authorHandle)},${Number(limit)},${Number(offset)})`
      )
    );
  }

  async listMarketOffers(tokenId = 0) {
    return JSON.parse(await this.qeval(this.config.marketPath, `GetOffersJSON(${Number(tokenId)})`));
  }

  async listPostOffers(postId = 0) {
    return JSON.parse(await this.qeval(this.config.marketPath, `GetPostOffersJSON(${Number(postId)})`));
  }

  async listSaleHistory(postId = 0, limit = 30) {
    return JSON.parse(
      await this.qeval(this.config.marketPath, `GetSaleHistoryJSON(${Number(postId)},${Number(limit)})`)
    );
  }

  async getCreatorMembers(handle) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetCreatorMembersJSON(${JSON.stringify(handle)})`));
  }

  async getFollowers(handle) {
    return JSON.parse(await this.qeval(this.config.hubPath, `GetFollowersJSON(${JSON.stringify(handle)})`));
  }

  buildRssXml(creator, posts, baseUrl = "https://byline.press") {
    const esc = (s) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const cleanBase = baseUrl.replace(/\/+$/, "");
    const handle = creator?.handle || "byline";
    const items = (posts || [])
      .map((p) => {
        const link = `${cleanBase}/@${encodeURIComponent(p.authorHandle || handle)}/${encodeURIComponent(p.slug)}`;
        const pubDate = p.createdUnix ? new Date(p.createdUnix * 1000).toUTCString() : new Date().toUTCString();
        return [
          "    <item>",
          `      <title>${esc(p.title)}</title>`,
          `      <link>${esc(link)}</link>`,
          `      <guid isPermaLink="true">${esc(link)}</guid>`,
          `      <description>${esc(p.summary)}</description>`,
          `      <pubDate>${pubDate}</pubDate>`,
          "    </item>",
        ].join("\n");
      })
      .join("\n");

    return [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<rss version="2.0">',
      "  <channel>",
      `    <title>${esc(creator?.displayName || `@${handle}`)} on Byline</title>`,
      `    <link>${esc(`${cleanBase}/@${encodeURIComponent(handle)}`)}</link>`,
      `    <description>${esc(creator?.bio || "Permanent on-chain essays on Gno.land")}</description>`,
      items,
      "  </channel>",
      "</rss>",
    ].join("\n");
  }
}

export function formatGnot(ugnot) {
  const n = Number(ugnot || 0);
  if (n <= 0) return "0 GNOT";
  const whole = Math.floor(n / 1_000_000);
  const frac = n % 1_000_000;
  if (frac === 0) return `${whole} GNOT`;
  return `${whole}.${String(frac).padStart(6, "0").replace(/0+$/, "")} GNOT`;
}
