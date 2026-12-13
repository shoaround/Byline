export interface CreatorLink {
  label: string;
  url: string;
}

export interface CreatorProfile {
  handle: string;
  owner: string;
  displayName: string;
  bio: string;
  links: CreatorLink[];
  postCount: number;
  editionCount: number;
  tipCount: number;
  totalTipsUgnot: number;
  totalSalesUgnot: number;
  totalCitationsUgnot?: number;
  createdHeight: number;
  createdUnix: number;
}

export interface ArticlePost {
  id: number;
  slug: string;
  authorHandle: string;
  authorAddr: string;
  title: string;
  summary: string;
  body?: string;
  tags: string[];
  priceUgnot: number;
  maxSupply: number;
  mintedCount: number;
  totalEarnedUgnot: number;
  citationEarnedUgnot?: number;
  coAuthor: string;
  coAuthorBps: number;
  citedPostIds?: number[];
  citationBps?: number;
  citedByPostIds?: number[];
  noteCount?: number;
  version?: number;
  contentHash?: string;
  chainHash?: string;
  createdHeight: number;
  createdUnix: number;
}

export interface EditionReceipt {
  tokenId: number;
  postId: number;
  serial: number;
  collector: string;
  paidUgnot: number;
  referrer: string;
  mintedHeight: number;
  mintedUnix: number;
}

export interface TipEntry {
  id: number;
  creatorHandle: string;
  sender: string;
  amountUgnot: number;
  message: string;
  createdHeight: number;
  createdUnix: number;
}

export interface HubStats {
  creators: number;
  posts: number;
  editions: number;
  tips: number;
  totalVolumeUgnot: number;
}

export interface CreatorDetail {
  profile: CreatorProfile;
  posts: ArticlePost[];
  tips: TipEntry[];
}

export interface PostDetail {
  post: ArticlePost;
  editions: EditionReceipt[];
}

export interface CollectorEditionItem {
  edition: EditionReceipt;
  postTitle: string;
  authorHandle: string;
  slug: string;
  maxSupply: number;
}

export interface PostNote {
  id: number;
  postId: number;
  author: string;
  authorHandle: string;
  body: string;
  createdHeight: number;
  createdUnix: number;
}

export interface PressPublication {
  slug: string;
  title: string;
  description: string;
  editorHandle: string;
  editorCutBps: number;
  issueCount: number;
  totalEarnedUgnot: number;
}

export interface PressIssue {
  id: number;
  pubSlug: string;
  number: number;
  title: string;
  priceUgnot: number;
  collectedCount: number;
  postIds: number[];
}

export interface CollectorPerk {
  id: number;
  creator: string;
  postId: number;
  title: string;
  description: string;
  claimCount: number;
}

export interface MarketListing {
  tokenId: number;
  postId: number;
  serial: number;
  postTitle: string;
  authorHandle: string;
  seller: string;
  priceUgnot: number;
  royaltyBps: number;
  listedHeight: number;
}

export interface MarketStats {
  activeListings: number;
  totalSales: number;
  totalVolumeUgnot: number;
  totalRoyaltiesUgnot: number;
  royaltyBps: number;
  marketAddr: string;
}

export interface BountySubmission {
  postId: number;
  title: string;
  authorHandle: string;
}

export interface BountyItem {
  id: number;
  sponsor: string;
  title: string;
  brief: string;
  tagsCsv: string;
  rewardUgnot: number;
  status: "open" | "awarded" | "cancelled";
  winnerPostId: number;
  winnerAddr: string;
  createdHeight: number;
  submissions: BountySubmission[];
}

export interface BountyStats {
  totalBounties: number;
  openBounties: number;
  totalEscrowedUgnot: number;
  totalAwardedUgnot: number;
}
