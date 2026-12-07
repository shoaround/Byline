/**
 * @byline/sdk — Zero-dependency client for Byline v3 on Gno.land (onyx-1).
 * Queries r/byline/v3/hub, r/byline/v3/perks, and r/byline/v3/press over Tendermint ABCI JSON-RPC.
 */

export const DEFAULT_CONFIG = {
  rpcUrl: "https://rpc.latest.testnets.gno.land:443",
  namespace: "g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38",
  hubPath: "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/hub",
  perksPath: "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/perks",
  pressPath: "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v3/press",
  gnowebUrl: "https://onyx.testnets.gno.land",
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
    const res = await fetch(url);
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
}

export function formatGnot(ugnot) {
  const n = Number(ugnot || 0);
  if (n <= 0) return "0 GNOT";
  const whole = Math.floor(n / 1_000_000);
  const frac = n % 1_000_000;
  if (frac === 0) return `${whole} GNOT`;
  return `${whole}.${String(frac).padStart(6, "0").replace(/0+$/, "")} GNOT`;
}
