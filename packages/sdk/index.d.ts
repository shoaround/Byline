export interface BylineConfig {
  rpcUrl?: string;
  namespace?: string;
  hubPath?: string;
  perksPath?: string;
  pressPath?: string;
  gnowebUrl?: string;
}

export interface BylineStats {
  creators: number;
  posts: number;
  editions: number;
  tips: number;
  notes: number;
  totalVolumeUgnot: number;
}

export interface BylineProfile {
  handle: string;
  owner: string;
  displayName: string;
  bio: string;
  postCount: number;
  editionCount: number;
  tipCount: number;
  totalTipsUgnot: number;
  totalSalesUgnot: number;
  totalCitationsUgnot: number;
  links: Array<{ label: string; url: string }>;
}

export interface BylinePost {
  id: number;
  slug: string;
  authorHandle: string;
  authorAddr: string;
  title: string;
  summary: string;
  body?: string;
  tags: string[];
  wordCount: number;
  readingMinutes: number;
  priceUgnot: number;
  maxSupply: number;
  mintedCount: number;
  totalEarnedUgnot: number;
  citationEarnedUgnot: number;
  citedPostIds: number[];
  citationBps: number;
  citedByPostIds: number[];
  noteCount: number;
  version: number;
  contentHash: string;
  chainHash: string;
}

export interface BylineEditionProof {
  valid: boolean;
  tokenId: number;
  postId: number;
  owner: string;
  minter: string;
  mintedVersion: number;
  latestVersion: number;
  mintedHash: string;
  currentHash: string;
  chainHash: string;
  citedPostIds: number[];
}

export declare class BylineClient {
  constructor(config?: BylineConfig);
  getStats(): Promise<BylineStats>;
  listCreators(): Promise<BylineProfile[]>;
  getProfile(handle: string): Promise<BylineProfile | null>;
  listPosts(limit?: number): Promise<BylinePost[]>;
  getPost(postId: number): Promise<BylinePost | null>;
  getPostNotes(postId: number): Promise<any[]>;
  getCreatorTips(handle: string): Promise<any[]>;
  getCollectorEditions(address: string): Promise<any[]>;
  verifyEdition(tokenId: number): Promise<BylineEditionProof>;
  getEditionSvg(tokenId: number): Promise<string>;
  getCitationGraphSvg(postId: number): Promise<string>;
  listPerks(): Promise<any[]>;
  listPublications(): Promise<any[]>;
  listIssues(): Promise<any[]>;
  renderHub(path?: string): Promise<string>;
}

export declare function formatGnot(ugnot: number): string;
