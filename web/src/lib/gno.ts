import type {
  ArticlePost,
  CollectorEditionItem,
  CollectorPerk,
  CreatorDetail,
  CreatorProfile,
  HubStats,
  PostDetail,
  PostNote,
  PressIssue,
  PressPublication,
} from "@/types";

export const GNO_RPC_URL =
  import.meta.env.VITE_GNO_RPC || "https://rpc.gno.land:443";
export const BYLINE_REALM_PATH =
  import.meta.env.VITE_REALM_PATH ||
  "gno.land/r/g1ww8skjy9zvn6wg4pcky8r6pktk3jmhw8xw0u38/byline/v4/hub";
export const BYLINE_PRESS_PATH = BYLINE_REALM_PATH.replace(/\/hub$/, "/press");
export const BYLINE_PERKS_PATH = BYLINE_REALM_PATH.replace(/\/hub$/, "/perks");
export const BYLINE_MARKET_PATH = BYLINE_REALM_PATH.replace(/\/hub$/, "/market");
export const BYLINE_BOUNTIES_PATH = BYLINE_REALM_PATH.replace(/\/hub$/, "/bounties");
export const GNOWEB_BASE_URL =
  import.meta.env.VITE_GNOWEB_URL || "https://gno.land";

function toHex(str: string): string {
  const bytes = new TextEncoder().encode(str);
  return (
    "0x" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  );
}

function fromBase64(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Unwraps Gno vm/qeval string return format: ("<go-quoted-string>" string)
 */
function unwrapGnoStringResult(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^\((".*")\s+string\)$/s);
  if (match && match[1]) {
    try {
      return JSON.parse(match[1]);
    } catch {
      return match[1].slice(1, -1);
    }
  }
  return trimmed;
}

const CACHE_TTL_MS = 30_000;
const evalCache = new Map<string, { value: string; expiresAt: number }>();

export function invalidateGnoCache(): void {
  evalCache.clear();
}

export async function queryRealmEval(
  expression: string,
  bypassCache = false,
  pkgPath = BYLINE_REALM_PATH
): Promise<string> {
  const now = Date.now();
  const cacheKey = `${pkgPath}::${expression}`;
  if (!bypassCache) {
    const cached = evalCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      return cached.value;
    }
  }

  const baseRpc = GNO_RPC_URL.replace(/\/+$/, "");
  const isLocalRpc = baseRpc.includes("127.0.0.1") || baseRpc.includes("localhost");
  const isMainnetRpc = baseRpc.includes("rpc.gno.land") && !baseRpc.includes("testnets");
  const candidates =
    isLocalRpc || isMainnetRpc
      ? [baseRpc]
      : Array.from(
          new Set([
            baseRpc,
            "https://rpc.onyx.testnets.gno.land",
            "https://gnoland-testnet-rpc.itrocket.net",
            "https://gno.rpc.testnet.cumulo.me",
          ])
        );

  const payload = `${pkgPath}.${expression}`;
  const hexData = toHex(payload);
  let lastErr: unknown = null;

  for (const rpc of candidates) {
    try {
      const queryUrl = `${rpc}/abci_query?path=%22vm/qeval%22&data=${hexData}`;
      const res = await fetch(queryUrl, { signal: AbortSignal.timeout(8_000) });
      if (!res.ok) {
        lastErr = new Error(`RPC HTTP ${res.status}`);
        continue;
      }
      const json = await res.json();
      const resp = json?.result?.response;
      if (!resp) {
        lastErr = new Error("Malformed ABCI response");
        continue;
      }
      if (resp.ResponseBase?.Error) {
        const errText = resp?.ResponseBase?.Log || resp?.Log || "Realm query failed";
        throw new Error(String(errText));
      }
      const b64 = resp.ResponseBase?.Data || resp.Value || "";
      if (!b64) {
        throw new Error("Empty ABCI response");
      }
      const decoded = fromBase64(b64);
      const value = unwrapGnoStringResult(decoded);
      evalCache.set(cacheKey, { value, expiresAt: now + CACHE_TTL_MS });
      return value;
    } catch (err) {
      if (err instanceof Error && (err.message.includes("Realm query failed") || err.message.includes("Empty ABCI") || err.message.includes("package not found"))) {
        throw err;
      }
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("All Gno RPC endpoints failed");
}

export function formatGnot(ugnot: number): string {
  if (!ugnot || ugnot <= 0) return "0 GNOT";
  const whole = Math.floor(ugnot / 1_000_000);
  const frac = ugnot % 1_000_000;
  if (frac === 0) return `${whole} GNOT`;
  const fracStr = String(frac).padStart(6, "0").replace(/0+$/, "");
  return `${whole}.${fracStr} GNOT`;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length <= 16) return addr;
  return `${addr.slice(0, 10)}...${addr.slice(-6)}`;
}

export async function fetchHubStats(): Promise<HubStats> {
  const raw = await queryRealmEval("GetStatsJSON()");
  return JSON.parse(raw) as HubStats;
}

export async function fetchCreators(offset = 0, limit = 24): Promise<CreatorProfile[]> {
  const raw = await queryRealmEval(`ListCreatorsJSON()`);
  const list = JSON.parse(raw) as CreatorProfile[];
  return list.slice(offset, offset + limit);
}

export async function fetchCreatorDetail(handle: string): Promise<CreatorDetail> {
  const safe = JSON.stringify(handle);
  const [profRaw, postsRaw, tipsRaw] = await Promise.all([
    queryRealmEval(`GetProfileJSON(${safe})`),
    queryRealmEval(`GetCreatorPostsJSON(${safe})`),
    queryRealmEval(`GetCreatorTipsJSON(${safe})`),
  ]);
  const profile = JSON.parse(profRaw);
  if (!profile || profile.error) throw new Error(profile?.error || "Creator not found");
  const posts = JSON.parse(postsRaw) as ArticlePost[];
  const tips = JSON.parse(tipsRaw);
  return { profile, posts, tips } as CreatorDetail;
}

export async function fetchPosts(offset = 0, limit = 24): Promise<ArticlePost[]> {
  const raw = await queryRealmEval(`ListPostsJSON(${offset + limit})`);
  const list = JSON.parse(raw) as ArticlePost[];
  return list.slice(offset, offset + limit);
}

export async function fetchPostDetail(postId: number): Promise<PostDetail> {
  const raw = await queryRealmEval(`GetPostJSON(${postId})`);
  const post = JSON.parse(raw);
  if (!post || post.error) throw new Error(post?.error || "Post not found");
  return {
    post,
    editions: [],
    revisions: [],
  } as unknown as PostDetail;
}

export async function fetchEditionSVG(tokenId: number): Promise<string> {
  return queryRealmEval(`GetEditionSVG(${tokenId})`);
}

export async function fetchEditionMetadataURI(tokenId: number): Promise<string> {
  try {
    return await queryRealmEval(`TokenURIOf("${tokenId}")`);
  } catch {
    return queryRealmEval(`TokenURI(${tokenId})`);
  }
}

export async function fetchCollectorEditions(addr: string): Promise<CollectorEditionItem[]> {
  const raw = await queryRealmEval(`GetCollectorEditionsJSON(${JSON.stringify(addr)})`);
  const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
  if (!Array.isArray(parsed)) return [];
  return parsed.map((row) => {
    if (row.edition && typeof row.edition === "object") {
      return row as unknown as CollectorEditionItem;
    }
    return {
      edition: {
        tokenId: Number(row.tokenId || 0),
        postId: Number(row.postId || 0),
        serial: Number(row.serial || 1),
        collector: String(row.collector || addr),
        paidUgnot: Number(row.paidUgnot || 0),
        referrer: String(row.referrer || ""),
        mintedHeight: Number(row.mintedHeight || 0),
        mintedUnix: Number(row.mintedUnix || 0),
      },
      postTitle: String(row.title || row.postTitle || "Untitled Edition"),
      authorHandle: String(row.authorHandle || "unknown"),
      slug: String(row.slug || "edition"),
      maxSupply: Number(row.maxSupply || 0),
    };
  });
}

export async function fetchPostNotes(postId: number): Promise<PostNote[]> {
  const raw = await queryRealmEval(`GetPostNotesJSON(${postId})`);
  return JSON.parse(raw) as PostNote[];
}

export async function fetchPressPublications(): Promise<PressPublication[]> {
  const raw = await queryRealmEval("GetPublicationsJSON()", false, BYLINE_PRESS_PATH);
  return JSON.parse(raw) as PressPublication[];
}

export async function fetchPressIssues(): Promise<PressIssue[]> {
  const raw = await queryRealmEval("GetIssuesJSON()", false, BYLINE_PRESS_PATH);
  return JSON.parse(raw) as PressIssue[];
}

export async function fetchCollectorPerks(): Promise<CollectorPerk[]> {
  const raw = await queryRealmEval("GetPerksJSON()", false, BYLINE_PERKS_PATH);
  return JSON.parse(raw) as CollectorPerk[];
}

export async function fetchMarketListings(): Promise<import("@/types").MarketListing[]> {
  const raw = await queryRealmEval("GetListingsJSON()", false, BYLINE_MARKET_PATH);
  return JSON.parse(raw) as import("@/types").MarketListing[];
}

export async function fetchMarketStats(): Promise<import("@/types").MarketStats> {
  const raw = await queryRealmEval("GetMarketStatsJSON()", false, BYLINE_MARKET_PATH);
  return JSON.parse(raw) as import("@/types").MarketStats;
}

export async function fetchMarketAddress(): Promise<string> {
  return queryRealmEval("GetMarketAddress()", false, BYLINE_MARKET_PATH);
}

export async function fetchBounties(): Promise<import("@/types").BountyItem[]> {
  const raw = await queryRealmEval("GetBountiesJSON()", false, BYLINE_BOUNTIES_PATH);
  return JSON.parse(raw) as import("@/types").BountyItem[];
}

export async function fetchBountyStats(): Promise<import("@/types").BountyStats> {
  const raw = await queryRealmEval("GetBountyStatsJSON()", false, BYLINE_BOUNTIES_PATH);
  return JSON.parse(raw) as import("@/types").BountyStats;
}

export async function fetchFollowingHandles(addr: string): Promise<string[]> {
  if (!addr) return [];
  const raw = await queryRealmEval(`GetFollowingHandlesJSON(${JSON.stringify(addr)})`);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as string[]) : [];
}

export async function fetchWalletMintedCount(postId: number, addr: string): Promise<number> {
  if (!addr || !postId) return 0;
  const raw = await queryRealmEval(`GetWalletMintedCount(${postId}, ${JSON.stringify(addr)})`);
  const m = raw.match(/-?\d+/);
  return m ? Number(m[0]) : 0;
}

export async function fetchPostCollectors(postId: number): Promise<import("@/types").PostCollectorEntry[]> {
  const raw = await queryRealmEval(`GetPostCollectorsJSON(${postId})`);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").PostCollectorEntry[]) : [];
}


export async function fetchSeries(
  authorHandle = "",
  limit = 50,
  offset = 0
): Promise<import("@/types").ArticleSeries[]> {
  const raw = await queryRealmEval(
    `ListSeriesJSON(${JSON.stringify(authorHandle)},${limit},${offset})`
  );
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").ArticleSeries[]) : [];
}

export async function fetchMarketOffers(
  tokenId = 0
): Promise<import("@/types").MarketOffer[]> {
  const raw = await queryRealmEval(`GetOffersJSON(${tokenId})`, false, BYLINE_MARKET_PATH);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").MarketOffer[]) : [];
}


export async function fetchCreatorMembers(
  handle: string
): Promise<import("@/types").CreatorMembership[]> {
  if (!handle) return [];
  const raw = await queryRealmEval(`GetCreatorMembersJSON(${JSON.stringify(handle)})`);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").CreatorMembership[]) : [];
}

export async function fetchFollowers(
  handle: string
): Promise<import("@/types").FollowerEntry[]> {
  if (!handle) return [];
  const raw = await queryRealmEval(`GetFollowersJSON(${JSON.stringify(handle)})`);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").FollowerEntry[]) : [];
}

export async function fetchMarketPostOffers(
  postId = 0
): Promise<import("@/types").PostOffer[]> {
  const raw = await queryRealmEval(`GetPostOffersJSON(${postId})`, false, BYLINE_MARKET_PATH);
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").PostOffer[]) : [];
}

export async function fetchMarketSaleHistory(
  postId = 0,
  limit = 30
): Promise<import("@/types").MarketSaleRecord[]> {
  const raw = await queryRealmEval(
    `GetSaleHistoryJSON(${postId},${limit})`,
    false,
    BYLINE_MARKET_PATH
  );
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? (parsed as import("@/types").MarketSaleRecord[]) : [];
}

export async function fetchVerifyEdition(
  tokenId: number
): Promise<import("@/types").EditionVerification> {
  const raw = await queryRealmEval(`VerifyEditionJSON(${tokenId})`);
  return JSON.parse(raw) as import("@/types").EditionVerification;
}
