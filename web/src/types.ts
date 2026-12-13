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
  totalMembershipUgnot?: number;
  followerCount?: number;
  memberCount?: number;
  pinnedPostId?: number;
  membershipTitle?: string;
  membershipPriceUgnot?: number;
  membershipDurationDays?: number;
  createdHeight: number;
  createdUnix: number;
}

export interface PostRevision {
  version: number;
  title?: string;
  summary?: string;
  contentHash: string;
  chainHash: string;
  updatedHeight: number;
  updatedUnix: number;
}

export interface PostCollectorEntry {
  tokenId: number;
  serial: number;
  collector: string;
  collectorHandle: string;
  minter: string;
  paidUgnot: number;
  version: number;
  mintedHeight: number;
  mintedUnix: number;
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
  maxPerWallet?: number;
  collectUntilUnix?: number;
  collectClosed?: boolean;
  memberFreeCollect?: boolean;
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
  revisions?: PostRevision[];
  coverUrl?: string;
  seriesSlug?: string;
  pinnedNoteId?: number;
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
  parentNoteId?: number;
  author: string;
  authorHandle: string;
  quote?: string;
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
  activeOffers?: number;
  activePostOffers?: number;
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


export interface ArticleSeries {
  id: number;
  slug: string;
  title: string;
  description: string;
  authorAddr: string;
  authorHandle: string;
  postIds: number[];
  createdUnix: number;
}

export interface MarketOffer {
  id: number;
  tokenId: number;
  postId: number;
  serial: number;
  postTitle: string;
  authorHandle: string;
  bidder: string;
  priceUgnot: number;
  createdHeight: number;
}


export interface CreatorMembership {
  handle: string;
  member: string;
  memberHandle: string;
  expiresUnix: number;
  paidUgnot: number;
  joinedUnix: number;
}

export interface FollowerEntry {
  addr: string;
  handle: string;
}

export interface PostOffer {
  id: number;
  postId: number;
  postTitle: string;
  authorHandle: string;
  bidder: string;
  priceUgnot: number;
  createdHeight: number;
}

export interface MarketSaleRecord {
  id: number;
  tokenId: number;
  postId: number;
  serial: number;
  postTitle: string;
  authorHandle: string;
  seller: string;
  buyer: string;
  priceUgnot: number;
  royaltyUgnot: number;
  kind: string;
  height: number;
  unix: number;
}

export interface ReadingHighlight {
  id: string;
  postId: number;
  postTitle: string;
  authorHandle: string;
  quote: string;
  createdAt: number;
}

export interface EditionVerification {
  valid: boolean;
  error?: string;
  tokenId?: number;
  postId?: number;
  owner?: string;
  minter?: string;
  mintedVersion?: number;
  latestVersion?: number;
  mintedHash?: string;
  currentHash?: string;
  chainHash?: string;
  citedPostIds?: number[];
}
