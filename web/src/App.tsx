import React, { Suspense, lazy, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, ChevronDown, FileText, LogOut, Moon, PenLine, Search, Sun, User, Wallet } from "lucide-react";
import { ArticleReaderView } from "@/components/ArticleReaderView";
import { CommandPalette } from "@/components/CommandPalette";
import { CollectModal } from "@/components/CollectModal";
import { BountiesView } from "@/components/BountiesView";
import { CollectionView } from "@/components/CollectionView";
import { CreatorHubView } from "@/components/CreatorHubView";
import { DocsView, type DocsSectionId } from "@/components/DocsView";
import { ExploreView } from "@/components/ExploreView";
import { LandingView } from "@/components/LandingView";
import { MarketView } from "@/components/MarketView";
import { MyArticlesView } from "@/components/MyArticlesView";
import { PressView } from "@/components/PressView";
import { SignInModal } from "@/components/SignInModal";
const StudioView = lazy(() =>
  import("@/components/StudioView").then((m) => ({ default: m.StudioView }))
);
import { TipModal } from "@/components/TipModal";
import { TxStatusModal, type TxModalState } from "@/components/TxStatusModal";
import { WalletGate } from "@/components/WalletGate";
import {
  callBylineBatchContract,
  callBylineContract,
  connectAdena,
  disconnectAdenaSession,
  getCachedAdenaAccount,
  isAdenaInstalled,
  restoreAdenaSession,
  type AdenaAccount,
} from "@/lib/adena";
import { loadBookmarks, toggleBookmark } from "@/lib/bookmarks";
import {
  createDraftId,
  deleteDraft,
  exportDraftMarkdown,
  loadDrafts,
  upsertDraft,
  type StoryDraft,
} from "@/lib/drafts";
import {
  addHighlight,
  loadHighlights,
  removeHighlight,
} from "@/lib/highlights";
import { clearMutedHandles, loadMutedHandles, toggleMutedHandle } from "@/lib/muted";
import {
  BYLINE_BOUNTIES_PATH,
  BYLINE_MARKET_PATH,
  BYLINE_PERKS_PATH,
  BYLINE_PRESS_PATH,
  BYLINE_REALM_PATH,
  GNOWEB_BASE_URL,
  fetchBounties,
  fetchBountyStats,
  fetchCollectorEditions,
  fetchCollectorPerks,
  fetchCreatorDetail,
  fetchCreatorMembers,
  fetchCreators,
  fetchFollowers,
  fetchFollowingHandles,
  fetchMarketAddress,
  fetchMarketListings,
  fetchMarketOffers,
  fetchMarketPostOffers,
  fetchMarketSaleHistory,
  fetchMarketStats,
  fetchPostCollectors,
  fetchPostDetail,
  fetchPostNotes,
  fetchPosts,
  fetchPressIssues,
  fetchPressPublications,
  fetchSeries,
  fetchVerifyEdition,
  fetchWalletMintedCount,
  formatGnot,
  invalidateGnoCache,
  shortAddr,
} from "@/lib/gno";
import type {
  ArticlePost,
  ArticleSeries,
  BountyItem,
  BountyStats,
  CollectorEditionItem,
  CollectorPerk,
  CreatorMembership,
  CreatorProfile,
  EditionReceipt,
  MarketListing,
  MarketOffer,
  MarketSaleRecord,
  MarketStats,
  PostNote,
  PostOffer,
  PressIssue,
  PressPublication,
  ReadingHighlight,
  TipEntry,
} from "@/types";

type ViewState =
  | { kind: "landing" }
  | { kind: "explore" }
  | { kind: "market" }
  | { kind: "bounties" }
  | { kind: "press" }
  | { kind: "collection" }
  | { kind: "stories" }
  | { kind: "creator"; handle: string }
  | { kind: "post"; postId?: number; handle?: string; slug?: string }
  | { kind: "studio" }
  | { kind: "docs"; section: DocsSectionId };

const DOCS_SECTIONS: DocsSectionId[] = [
  "quickstart",
  "reader",
  "writer",
  "market",
  "citations",
  "contracts",
  "security",
  "terms",
  "privacy",
  "cookies",
  "legal",
];

function parseViewFromPath(pathname: string): ViewState {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/explore") return { kind: "explore" };
  if (clean === "/market") return { kind: "market" };
  if (clean === "/bounties") return { kind: "bounties" };
  if (clean === "/graph") return { kind: "explore" };
  if (clean === "/press") return { kind: "press" };
  if (clean === "/collection") return { kind: "collection" };
  if (clean === "/stories") return { kind: "stories" };
  if (clean === "/studio") return { kind: "studio" };
  if (clean === "/docs") return { kind: "docs", section: "quickstart" };
  if (clean.startsWith("/docs/")) {
    const seg = clean.slice(6).toLowerCase() as DocsSectionId;
    return { kind: "docs", section: DOCS_SECTIONS.includes(seg) ? seg : "quickstart" };
  }
  if (clean === "/terms" || clean === "/privacy" || clean === "/cookies" || clean === "/legal") {
    return { kind: "docs", section: clean.slice(1) as DocsSectionId };
  }
  if (clean.startsWith("/@") && clean.length > 2) {
    const rest = clean.slice(2);
    const slashIdx = rest.indexOf("/");
    if (slashIdx > 0 && slashIdx < rest.length - 1) {
      const handle = decodeURIComponent(rest.slice(0, slashIdx)).toLowerCase();
      const slug = decodeURIComponent(rest.slice(slashIdx + 1)).toLowerCase();
      return { kind: "post", handle, slug };
    }
    return { kind: "creator", handle: decodeURIComponent(rest).toLowerCase() };
  }
  if (clean.startsWith("/p/")) {
    const id = Number(clean.slice(3));
    if (Number.isFinite(id) && id > 0) return { kind: "post", postId: id };
  }
  return { kind: "landing" };
}

function viewToPath(v: ViewState, allPosts: ArticlePost[] = []): string {
  switch (v.kind) {
    case "explore":
      return "/explore";
    case "market":
      return "/market";
    case "bounties":
      return "/bounties";
    case "press":
      return "/press";
    case "collection":
      return "/collection";
    case "stories":
      return "/stories";
    case "studio":
      return "/studio";
    case "docs":
      return v.section === "quickstart" ? "/docs" : `/docs/${v.section}`;
    case "creator":
      return `/@${encodeURIComponent(v.handle)}`;
    case "post": {
      if (v.handle && v.slug) {
        return `/@${encodeURIComponent(v.handle)}/${encodeURIComponent(v.slug)}`;
      }
      const match = v.postId ? allPosts.find((p) => p.id === v.postId) : undefined;
      if (match) {
        return `/@${encodeURIComponent(match.authorHandle)}/${encodeURIComponent(match.slug)}`;
      }
      return v.postId ? `/p/${v.postId}` : "/explore";
    }
    default:
      return "/";
  }
}

const CHAIN_CACHE_KEY = "byline-chain-cache-v1";

function loadChainCache(): {
  creators: CreatorProfile[];
  posts: ArticlePost[];
  publications: PressPublication[];
  issues: PressIssue[];
  perks: CollectorPerk[];
} | null {
  try {
    const raw = localStorage.getItem(CHAIN_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function App() {
  const [view, setViewState] = useState<ViewState>(() =>
    typeof window !== "undefined" ? parseViewFromPath(window.location.pathname) : { kind: "landing" }
  );

  const setView = (next: ViewState) => {
    setViewState(next);
    const targetPath = viewToPath(next, posts);
    if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
  };

  useEffect(() => {
    const onPopState = () => {
      setViewState(parseViewFromPath(window.location.pathname));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === "undefined") return false;
    return document.documentElement.classList.contains("dark");
  });
  const [searchQuery, setSearchQuery] = useState("");

  const initialCache = useMemo(() => loadChainCache(), []);
  const [isLiveChain, setIsLiveChain] = useState(Boolean(initialCache));
  const [hubLoading, setHubLoading] = useState(!initialCache);
  const [creators, setCreators] = useState<CreatorProfile[]>(initialCache?.creators || []);
  const [posts, setPosts] = useState<ArticlePost[]>(initialCache?.posts || []);
  const [tips, setTips] = useState<TipEntry[]>([]);
  const [editions, setEditions] = useState<EditionReceipt[]>([]);
  const [myCollection, setMyCollection] = useState<CollectorEditionItem[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<number[]>(() => loadBookmarks(getCachedAdenaAccount()?.address));
  const [activePostBody, setActivePostBody] = useState<string>("");
  const [activePostNotes, setActivePostNotes] = useState<PostNote[]>([]);
  const [publications, setPublications] = useState<PressPublication[]>(initialCache?.publications || []);
  const [issues, setIssues] = useState<PressIssue[]>(initialCache?.issues || []);
  const [perks, setPerks] = useState<CollectorPerk[]>(initialCache?.perks || []);
  const [marketListings, setMarketListings] = useState<MarketListing[]>([]);
  const [marketOffers, setMarketOffers] = useState<MarketOffer[]>([]);
  const [marketPostOffers, setMarketPostOffers] = useState<PostOffer[]>([]);
  const [marketSaleHistory, setMarketSaleHistory] = useState<MarketSaleRecord[]>([]);
  const [marketStats, setMarketStats] = useState<MarketStats | null>(null);
  const [seriesList, setSeriesList] = useState<ArticleSeries[]>([]);
  const [activeCreatorMembers, setActiveCreatorMembers] = useState<CreatorMembership[]>([]);
  const [activeCreatorCollected, setActiveCreatorCollected] = useState<CollectorEditionItem[]>([]);
  const [highlights, setHighlights] = useState<ReadingHighlight[]>(() =>
    loadHighlights(getCachedAdenaAccount()?.address)
  );
  const [mutedHandles, setMutedHandles] = useState<string[]>(() => loadMutedHandles());
  const [commandOpen, setCommandOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [bounties, setBounties] = useState<BountyItem[]>([]);
  const [bountyStats, setBountyStats] = useState<BountyStats | null>(null);
  const [followingHandles, setFollowingHandles] = useState<string[]>([]);
  const [followBusy, setFollowBusy] = useState(false);

  const [account, setAccount] = useState<AdenaAccount | null>(() => getCachedAdenaAccount());
  const [studioMode, setStudioMode] = useState<"write" | "profile">("write");
  const [walletMenuOpen, setWalletMenuOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activitySeenCount, setActivitySeenCount] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("byline-activity-seen-v1") || "0");
    } catch {
      return 0;
    }
  });
  const [pendingView, setPendingView] = useState<ViewState | null>(null);
  const [toast, setToast] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [txModal, setTxModal] = useState<TxModalState | null>(null);

  // Modals
  const [collectTarget, setCollectTarget] = useState<ArticlePost | null>(null);
  const [tipTarget, setTipTarget] = useState<CreatorProfile | null>(null);
  const [signInModal, setSignInModal] = useState<{ open: boolean; reason?: string }>({
    open: false,
  });

  // Tip & Collect inputs
  const [tipGnot, setTipGnot] = useState("1");
  const [tipMessage, setTipMessage] = useState("");
  const [collectQuantity, setCollectQuantity] = useState(1);
  const [giftRecipient, setGiftRecipient] = useState("");
  const [walletMintedCount, setWalletMintedCount] = useState(0);
  const [referrerInput, setReferrerInput] = useState(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("ref")?.trim() || "";
  });

  // Studio: Profile form
  const [handleInput, setHandleInput] = useState("");
  const [displayNameInput, setDisplayNameInput] = useState("");
  const [bioInput, setBioInput] = useState("");
  const [linksInput, setLinksInput] = useState("");

  // Studio: Publish & Edit form + Multi-draft auto-save
  const [editingPost, setEditingPost] = useState<ArticlePost | null>(null);
  const [drafts, setDrafts] = useState<StoryDraft[]>([]);
  const [activeDraftId, setActiveDraftId] = useState<string>(() => createDraftId());
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [postSlug, setPostSlug] = useState("");
  const [postTitle, setPostTitle] = useState("");
  const [postSummary, setPostSummary] = useState("");
  const [postBody, setPostBody] = useState("");
  const [postTags, setPostTags] = useState("");
  const [postPriceGnot, setPostPriceGnot] = useState("1");
  const [postMaxSupply, setPostMaxSupply] = useState("50");
  const [postMaxPerWallet, setPostMaxPerWallet] = useState("0");
  const [postCollectWindowHours, setPostCollectWindowHours] = useState("0");
  const [postCoverUrl, setPostCoverUrl] = useState("");
  const [postSeriesSlug, setPostSeriesSlug] = useState("");
  const [postMemberFree, setPostMemberFree] = useState(false);
  const [postCoAuthor, setPostCoAuthor] = useState("");
  const [postCoAuthorPct, setPostCoAuthorPct] = useState("0");
  const [citedPostIds, setCitedPostIds] = useState<number[]>([]);
  const [citationPct, setCitationPct] = useState("10");

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("byline-theme", next ? "dark" : "light");
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next ? "#131210" : "#F7F5F0");
      return next;
    });
  };

  const notify = (kind: "ok" | "err", text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const loadHub = async (forceRefresh = false) => {
    if (forceRefresh) invalidateGnoCache();
    try {
      const [liveCreators, livePosts, liveSeries, livePubs, liveIssues, livePerks, liveListings, liveOffers, livePostOffers, liveSaleHist, liveMStats, liveBounties, liveBStats] = await Promise.all([
        fetchCreators(0, 30),
        fetchPosts(0, 30),
        fetchSeries("", 50, 0).catch(() => [] as ArticleSeries[]),
        fetchPressPublications().catch(() => [] as PressPublication[]),
        fetchPressIssues().catch(() => [] as PressIssue[]),
        fetchCollectorPerks().catch(() => [] as CollectorPerk[]),
        fetchMarketListings().catch(() => [] as MarketListing[]),
        fetchMarketOffers(0).catch(() => [] as MarketOffer[]),
        fetchMarketPostOffers(0).catch(() => [] as PostOffer[]),
        fetchMarketSaleHistory(0, 30).catch(() => [] as MarketSaleRecord[]),
        fetchMarketStats().catch(() => null),
        fetchBounties().catch(() => [] as BountyItem[]),
        fetchBountyStats().catch(() => null),
      ]);
      setCreators(liveCreators);
      setPosts(livePosts);
      setSeriesList(liveSeries);
      setPublications(livePubs);
      setIssues(liveIssues);
      setPerks(livePerks);
      setMarketListings(liveListings);
      setMarketOffers(liveOffers);
      setMarketPostOffers(livePostOffers);
      setMarketSaleHistory(liveSaleHist);
      setMarketStats(liveMStats);
      setBounties(liveBounties);
      setBountyStats(liveBStats);
      setIsLiveChain(true);
      setHubLoading(false);
      try {
        localStorage.setItem(
          CHAIN_CACHE_KEY,
          JSON.stringify({
            creators: liveCreators,
            posts: livePosts,
            publications: livePubs,
            issues: liveIssues,
            perks: livePerks,
          })
        );
      } catch {
        // ignore storage quota errors
      }
    } catch {
      setIsLiveChain(false);
      setHubLoading(false);
    }
  };

  useEffect(() => {
    loadHub();
    restoreAdenaSession().then((acc) => {
      if (acc) setAccount(acc);
    });
  }, []);

  useEffect(() => {
    setBookmarkedIds(loadBookmarks(account?.address));
    setHighlights(loadHighlights(account?.address));
    if (!account) {
      setMyCollection([]);
      setDrafts([]);
      return;
    }
    fetchCollectorEditions(account.address)
      .then((items) => setMyCollection(items))
      .catch(() => {});
    const saved = loadDrafts(account.address);
    setDrafts(saved);
    if (saved.length > 0 && !editingPost && !postTitle && !postBody) {
      const latest = saved[0];
      setActiveDraftId(latest.id);
      setPostTitle(latest.title);
      setPostSummary(latest.summary);
      setPostSlug(latest.slug);
      setPostBody(latest.body);
      setPostTags(latest.tags);
      setPostPriceGnot(latest.priceGnot || "1");
      setPostMaxSupply(latest.maxSupply || "50");
      setPostCoAuthor(latest.coAuthor || "");
      setPostCoAuthorPct(latest.coAuthorPct || "0");
      setCitedPostIds(latest.citedPostIds || []);
      setCitationPct(latest.citationPct || "10");
      setDraftSavedAt(latest.updatedAt);
    }
  }, [account]);

  // Debounced auto-save draft per wallet
  useEffect(() => {
    if (!account || editingPost) return;
    const hasContent = Boolean(postTitle.trim() || postSummary.trim() || postBody.trim());
    if (!hasContent) return;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      const updated = upsertDraft(account.address, {
        id: activeDraftId,
        title: postTitle,
        summary: postSummary,
        slug: postSlug,
        body: postBody,
        tags: postTags,
        priceGnot: postPriceGnot,
        maxSupply: postMaxSupply,
        coAuthor: postCoAuthor,
        coAuthorPct: postCoAuthorPct,
        citedPostIds,
        citationPct,
        updatedAt: now,
      });
      setDrafts(updated);
      setDraftSavedAt(now);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [
    account,
    editingPost,
    activeDraftId,
    postTitle,
    postSummary,
    postSlug,
    postBody,
    postTags,
    postPriceGnot,
    postMaxSupply,
    postCoAuthor,
    postCoAuthorPct,
    citedPostIds,
    citationPct,
  ]);

  const handleSelectDraft = (d: StoryDraft) => {
    setEditingPost(null);
    setActiveDraftId(d.id);
    setPostTitle(d.title);
    setPostSummary(d.summary);
    setPostSlug(d.slug);
    setPostBody(d.body);
    setPostTags(d.tags);
    setPostPriceGnot(d.priceGnot || "1");
    setPostMaxSupply(d.maxSupply || "50");
    setPostCoAuthor(d.coAuthor || "");
    setPostCoAuthorPct(d.coAuthorPct || "0");
    setCitedPostIds(d.citedPostIds || []);
    setCitationPct(d.citationPct || "10");
    setDraftSavedAt(d.updatedAt);
  };

  const handleNewDraft = () => {
    setEditingPost(null);
    setActiveDraftId(createDraftId());
    setPostTitle("");
    setPostSummary("");
    setPostSlug("");
    setPostBody("");
    setPostTags("");
    setPostPriceGnot("1");
    setPostMaxSupply("50");
    setPostCoAuthor("");
    setPostCoAuthorPct("0");
    setCitedPostIds([]);
    setCitationPct("10");
    setDraftSavedAt(null);
  };

  const handleDeleteDraft = (draftId: string) => {
    if (!account) return;
    const next = deleteDraft(account.address, draftId);
    setDrafts(next);
    if (draftId === activeDraftId) {
      if (next.length > 0) {
        handleSelectDraft(next[0]);
      } else {
        handleNewDraft();
      }
    }
  };

  const handleExportMarkdown = () => {
    exportDraftMarkdown({
      title: postTitle,
      summary: postSummary,
      tags: postTags,
      body: postBody,
    });
    notify("ok", "Exported draft as Markdown (.md)");
  };

  const handleToggleBookmark = (postId: number) => {
    const wasSaved = bookmarkedIds.includes(postId);
    const next = toggleBookmark(account?.address, postId);
    setBookmarkedIds(next);
    notify("ok", wasSaved ? "Removed from Reading List" : "Saved to Reading List");
  };

  const savedPosts = useMemo(
    () =>
      bookmarkedIds
        .map((id) => posts.find((p) => p.id === id))
        .filter((p): p is ArticlePost => Boolean(p)),
    [bookmarkedIds, posts]
  );

  useEffect(() => {
    if (!account) {
      setFollowingHandles([]);
      return;
    }
    fetchFollowingHandles(account.address)
      .then((list) => setFollowingHandles(list))
      .catch(() => {});
  }, [account]);

  useEffect(() => {
    setCollectQuantity(1);
    setGiftRecipient("");
    if (!collectTarget || !account) {
      setWalletMintedCount(0);
      return;
    }
    fetchWalletMintedCount(collectTarget.id, account.address)
      .then((cnt) => setWalletMintedCount(cnt))
      .catch(() => setWalletMintedCount(0));
  }, [collectTarget, account]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (view.kind !== "post" && focusMode) {
      setFocusMode(false);
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    if (!isLiveChain) return;
    if (view.kind === "creator") {
      fetchCreatorDetail(view.handle)
        .then((detail) => {
          setTips(detail.tips);
          if (detail.profile?.owner) {
            fetchCollectorEditions(detail.profile.owner)
              .then(setActiveCreatorCollected)
              .catch(() => setActiveCreatorCollected([]));
          }
        })
        .catch(() => {});
      fetchCreatorMembers(view.handle)
        .then(setActiveCreatorMembers)
        .catch(() => setActiveCreatorMembers([]));
    } else if (view.kind === "post") {
      const matchedPost = view.postId
        ? posts.find((p) => p.id === view.postId)
        : view.handle && view.slug
          ? posts.find(
              (p) =>
                p.authorHandle.toLowerCase() === view.handle &&
                p.slug.toLowerCase() === view.slug
            )
          : undefined;
      const targetId = matchedPost?.id ?? view.postId;
      if (targetId) {
        fetchPostDetail(targetId)
          .then((detail) => {
            setActivePostBody(detail.post.body || "");
            setEditions(detail.editions);
          })
          .catch(() => {});
        fetchPostNotes(targetId)
          .then((list) => setActivePostNotes(list))
          .catch(() => setActivePostNotes([]));
      }
      if (matchedPost?.authorHandle) {
        fetchCreatorMembers(matchedPost.authorHandle)
          .then(setActiveCreatorMembers)
          .catch(() => setActiveCreatorMembers([]));
      } else {
        setActiveCreatorMembers([]);
      }
      if (matchedPost && typeof window !== "undefined") {
        const canonical = `/@${encodeURIComponent(matchedPost.authorHandle)}/${encodeURIComponent(matchedPost.slug)}`;
        if (window.location.pathname !== canonical) {
          window.history.replaceState(null, "", canonical);
        }
      }
    } else if (view.kind === "collection" && account) {
      fetchCollectorEditions(account.address)
        .then((items) => setMyCollection(items))
        .catch(() => {});
    }
  }, [view, isLiveChain, account, posts]);

  const handleConnect = async () => {
    if (account) {
      disconnectAdenaSession();
      setAccount(null);
      notify("ok", "Signed out");
      return;
    }
    try {
      if (!isAdenaInstalled()) {
        notify("err", "Install Adena from adena.app to finish signing in.");
        return;
      }
      const acc = await connectAdena();
      setAccount(acc);
      setSignInModal({ open: false });
      notify("ok", `Signed in as ${shortAddr(acc.address)}`);
      if (pendingView) {
        setView(pendingView);
        setPendingView(null);
      }
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Sign in failed");
    }
  };

  const openSignIn = (reason?: string, nextView?: ViewState) => {
    setPendingView(nextView || null);
    setSignInModal({ open: true, reason });
  };

  const openWrite = () => {
    setStudioMode("write");
    if (!account) {
      openSignIn("Sign in to write & publish", { kind: "studio" });
      return;
    }
    setView({ kind: "studio" });
  };

  const openProfileEditor = () => {
    setWalletMenuOpen(false);
    setStudioMode("profile");
    if (!account) {
      openSignIn("Sign in to edit your profile", { kind: "studio" });
      return;
    }
    setView({ kind: "studio" });
  };

  const requireWallet = (actionLabel: string): boolean => {
    if (!account) {
      openSignIn(`Sign in to ${actionLabel}`);
      return false;
    }
    return true;
  };

  const myCreator = useMemo(() => {
    if (!account) return null;
    return creators.find((c) => c.owner === account.address) || null;
  }, [account, creators]);

  const [prefilledForOwner, setPrefilledForOwner] = useState<string>("");

  useEffect(() => {
    if (!account || !myCreator) return;
    if (prefilledForOwner === `${account.address}:${myCreator.handle}`) return;
    setHandleInput(myCreator.handle);
    setDisplayNameInput(myCreator.displayName);
    setBioInput(myCreator.bio);
    if (myCreator.links?.length) {
      setLinksInput(
        myCreator.links
          .filter((l) => !l.label.startsWith("__byline_"))
          .map((l) => `${l.label}|${l.url}`)
          .join("\n")
      );
    }
    setPrefilledForOwner(`${account.address}:${myCreator.handle}`);
  }, [account, myCreator, prefilledForOwner]);

  const myPublishedPosts = useMemo(() => {
    if (!account) return [];
    return posts.filter(
      (p) => p.authorAddr === account.address || (myCreator && p.authorHandle === myCreator.handle)
    );
  }, [account, posts, myCreator]);

  const activeCreator = useMemo(() => {
    if (view.kind !== "creator") return null;
    return creators.find((c) => c.handle === view.handle) || null;
  }, [view, creators]);

  const activeCreatorPosts = useMemo(() => {
    if (!activeCreator) return [];
    return posts.filter((p) => p.authorHandle === activeCreator.handle);
  }, [activeCreator, posts]);

  const activeCreatorTips = useMemo(() => {
    if (!activeCreator) return [];
    return tips.filter((t) => t.creatorHandle === activeCreator.handle);
  }, [activeCreator, tips]);

  const activePost = useMemo(() => {
    if (view.kind !== "post") return null;
    if (view.postId) {
      return posts.find((p) => p.id === view.postId) || null;
    }
    if (view.handle && view.slug) {
      return (
        posts.find(
          (p) =>
            p.authorHandle.toLowerCase() === view.handle &&
            p.slug.toLowerCase() === view.slug
        ) || null
      );
    }
    return null;
  }, [view, posts]);

  const activePostAuthor = useMemo(() => {
    if (!activePost) return null;
    return creators.find((c) => c.handle === activePost.authorHandle) || null;
  }, [activePost, creators]);

  const collectModalPost = useMemo(() => {
    if (!collectTarget) return null;
    return posts.find((p) => p.id === collectTarget.id) || collectTarget;
  }, [collectTarget, posts]);

  const collectModalEditions = useMemo(() => {
    if (!collectModalPost) return [];
    return editions.filter((e) => e.postId === collectModalPost.id);
  }, [collectModalPost, editions]);

  const runOnChainTx = async (opts: {
    actionTitle: string;
    actionSubtitle: string;
    successHeadline: string;
    successMessage: string;
    primaryCtaLabel?: string;
    onPrimaryCta?: () => void;
    execute: () => Promise<string>;
    afterBroadcast?: () => Promise<void>;
    fallbackError: string;
  }) => {
    setBusy(true);
    setTxModal({
      phase: "signing",
      actionTitle: opts.actionTitle,
      actionSubtitle: opts.actionSubtitle,
      successHeadline: opts.successHeadline,
      successMessage: opts.successMessage,
      primaryCtaLabel: opts.primaryCtaLabel,
      onPrimaryCta: opts.onPrimaryCta,
    });
    const broadcastTimer = window.setTimeout(() => {
      setTxModal((prev) => (prev && prev.phase === "signing" ? { ...prev, phase: "broadcasting" } : prev));
    }, 2200);
    try {
      const txHash = await opts.execute();
      window.clearTimeout(broadcastTimer);
      setTxModal((prev) => (prev ? { ...prev, phase: "syncing", txHash } : prev));
      // Wait for Gno.land block finality before querying fresh on-chain state
      await new Promise((r) => window.setTimeout(r, 1800));
      invalidateGnoCache();
      if (opts.afterBroadcast) {
        await opts.afterBroadcast();
      }
      setTxModal({
        phase: "success",
        actionTitle: opts.actionTitle,
        actionSubtitle: opts.actionSubtitle,
        successHeadline: opts.successHeadline,
        successMessage: opts.successMessage,
        txHash,
        primaryCtaLabel: opts.primaryCtaLabel,
        onPrimaryCta: opts.onPrimaryCta,
      });
      // Silent follow-up data sync in case RPC node indexes 1 block later
      window.setTimeout(() => {
        loadHub(true).catch(() => {});
        if (view.kind === "creator") {
          fetchCreatorDetail(view.handle)
            .then((d) => setTips(d.tips))
            .catch(() => {});
        } else if (view.kind === "post" && view.postId) {
          fetchPostNotes(view.postId)
            .then((n) => setActivePostNotes(n))
            .catch(() => {});
        }
        if (account) {
          fetchCollectorEditions(account.address)
            .then((items) => setMyCollection(items))
            .catch(() => {});
        }
      }, 2400);
    } catch (err) {
      window.clearTimeout(broadcastTimer);
      const msg = err instanceof Error ? err.message : opts.fallbackError;
      setTxModal({
        phase: "error",
        actionTitle: opts.actionTitle,
        actionSubtitle: opts.actionSubtitle,
        successHeadline: opts.successHeadline,
        successMessage: opts.successMessage,
        errorMessage: msg,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSendTip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tipTarget) return;
    const ugnot = Math.round(Number(tipGnot) * 1_000_000);
    if (!Number.isFinite(ugnot) || ugnot <= 0) {
      notify("err", "Enter a valid GNOT tip amount.");
      return;
    }

    if (!account) {
      openSignIn("Sign in to tip creators");
      return;
    }
    const targetHandle = tipTarget.handle;
    const targetName = tipTarget.displayName || `@${targetHandle}`;
    const note = tipMessage.trim();
    await runOnChainTx({
      actionTitle: `Tipping @${targetHandle}`,
      actionSubtitle: `Sending ${formatGnot(ugnot)} directly to ${targetName}`,
      successHeadline: `You tipped ${formatGnot(ugnot)}!`,
      successMessage: `Your direct support just landed in @${targetHandle}'s wallet on Gno.land.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "TipCreator",
          args: [targetHandle, note],
          sendUgnot: ugnot,
          memo: `Tip @${targetHandle}`,
        }),
      afterBroadcast: async () => {
        setTipMessage("");
        setTipTarget(null);
        await loadHub(true);
        const detail = await fetchCreatorDetail(targetHandle).catch(() => null);
        if (detail) {
          setTips(detail.tips);
        }
      },
      fallbackError: "Tip failed",
    });
  };

  const handleCollect = async () => {
    if (!collectModalPost) return;
    if (
      collectModalPost.maxSupply > 0 &&
      collectModalPost.mintedCount >= collectModalPost.maxSupply
    ) {
      notify("err", "This edition is sold out.");
      return;
    }

    if (!account) {
      openSignIn("Sign in to collect editions");
      return;
    }
    const post = collectModalPost;
    const refAddr = referrerInput.trim();
    const gift = giftRecipient.trim();
    const qty = Math.max(1, Math.min(10, collectQuantity));
    const totalCost = post.priceUgnot * qty;
    const useExtended = qty > 1 || Boolean(gift);
    await runOnChainTx({
      actionTitle: gift ? `Gifting Edition to ${gift}` : "Collecting Edition",
      actionSubtitle:
        qty > 1
          ? `Minting ${qty} editions of "${post.title}"`
          : `Minting "${post.title}" directly to your wallet`,
      successHeadline: "Edition Collected!",
      successMessage: gift
        ? `Gifted ${qty} collectible ${qty === 1 ? "edition" : "editions"} of "${post.title}" to ${gift}.`
        : `You now own a permanent on-chain collectible edition of "${post.title}".`,
      primaryCtaLabel: "View Collection",
      onPrimaryCta: () => setView({ kind: "collection" }),
      execute: () =>
        useExtended
          ? callBylineContract({
              caller: account.address,
              func: "CollectPostFor",
              args: [String(post.id), gift, String(qty), refAddr],
              sendUgnot: totalCost,
              memo: `CollectFor #${post.id} x${qty}`,
            })
          : callBylineContract({
              caller: account.address,
              func: "CollectPost",
              args: [String(post.id), refAddr],
              sendUgnot: post.priceUgnot,
              memo: `Collect #${post.id}`,
            }),
      afterBroadcast: async () => {
        setCollectTarget(null);
        await loadHub(true);
        const items = await fetchCollectorEditions(account.address).catch(() => null);
        if (items) setMyCollection(items);
      },
      fallbackError: "Collect failed",
    });
  };

  const handleToggleFollow = async (handle: string) => {
    if (!account) {
      openSignIn(`Sign in to follow @${handle}`);
      return;
    }
    const already = followingHandles.includes(handle);
    setFollowBusy(true);
    try {
      await callBylineContract({
        caller: account.address,
        func: already ? "UnfollowCreator" : "FollowCreator",
        args: [handle],
        memo: `${already ? "Unfollow" : "Follow"} @${handle}`,
      });
      const updated = await fetchFollowingHandles(account.address).catch(() => null);
      if (updated) {
        setFollowingHandles(updated);
      } else {
        setFollowingHandles((prev) =>
          already ? prev.filter((h) => h !== handle) : [...prev, handle]
        );
      }
      await loadHub(true);
      notify("ok", already ? `Unfollowed @${handle}` : `Following @${handle}`);
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Follow update failed");
    } finally {
      setFollowBusy(false);
    }
  };

  const handleCloseCollecting = async (postId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Closing Edition Mint",
      actionSubtitle: "Permanently closing primary collects for this essay",
      successHeadline: "Collecting Closed",
      successMessage: "Primary edition minting is now closed for this article.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "CloseCollecting",
          args: [String(postId)],
          memo: `CloseCollecting #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Failed to close collecting",
    });
  };

  const handleCiteQuote = (sourcePost: ArticlePost, quote: string) => {
    if (!requireWallet("write and cite essays")) return;
    setEditingPost(null);
    setStudioMode("write");
    const citationBlock = `> "${quote}"\n> — @${sourcePost.authorHandle} ([[cite:${sourcePost.id}]])\n\n`;
    setPostBody((prev) => (prev.trim() ? `${prev}\n\n${citationBlock}` : citationBlock));
    setCitedPostIds((prev) =>
      prev.includes(sourcePost.id) ? prev : [...prev, sourcePost.id].slice(0, 4)
    );
    setView({ kind: "studio" });
    notify("ok", `Added quote & citation to #${sourcePost.id} in Studio`);
  };

  const handleRegisterProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanHandle = handleInput.trim().toLowerCase();
    if (cleanHandle.length < 3) {
      notify("err", "Handle must be at least 3 characters.");
      return;
    }
    if (!displayNameInput.trim()) {
      notify("err", "Display name is required.");
      return;
    }

    if (!account) {
      openSignIn("Sign in to save your profile");
      return;
    }
    const isUpdate = Boolean(myCreator);
    const activeHandle = myCreator ? myCreator.handle : cleanHandle;
    const displayName = displayNameInput.trim();
    const bio = bioInput.trim();
    const links = linksInput.trim();

    await runOnChainTx({
      actionTitle: isUpdate ? "Updating Profile" : "Creating Creator Hub",
      actionSubtitle: isUpdate
        ? `Saving @${activeHandle} changes on-chain`
        : `Registering @${activeHandle} on Gno.land`,
      successHeadline: isUpdate ? "Profile Updated!" : "Creator Hub Live!",
      successMessage: isUpdate
        ? `Your @${activeHandle} creator profile is updated on-chain.`
        : `Welcome to Byline! @${activeHandle} is now live on Gno.land.`,
      primaryCtaLabel: "View Profile",
      onPrimaryCta: () => setView({ kind: "creator", handle: activeHandle }),
      execute: () =>
        isUpdate
          ? callBylineContract({
              caller: account.address,
              func: "UpdateProfile",
              args: [displayName, bio, links],
              memo: `Update @${activeHandle}`,
            })
          : callBylineContract({
              caller: account.address,
              func: "RegisterProfile",
              args: [cleanHandle, displayName, bio, links],
              memo: `Register @${cleanHandle}`,
            }),
      afterBroadcast: async () => {
        await loadHub(true);
        setView({ kind: "creator", handle: activeHandle });
      },
      fallbackError: "Save profile failed",
    });
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug =
      postSlug.trim().toLowerCase() ||
      postTitle
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    if (!postTitle.trim() || !cleanSlug) {
      notify("err", "Title and slug are required.");
      return;
    }
    const priceUgnot = Math.max(0, Math.round(Number(postPriceGnot || "0") * 1_000_000));
    const maxSupply = Math.max(0, Math.round(Number(postMaxSupply || "0")));
    const maxPerWallet = Math.max(0, Math.round(Number(postMaxPerWallet || "0")));
    const windowHours = Math.max(0, Math.round(Number(postCollectWindowHours || "0")));
    const collectUntilUnix = windowHours > 0 ? Math.floor(Date.now() / 1000) + windowHours * 3600 : 0;
    const coAuthorBps = Math.min(
      5000,
      Math.max(0, Math.round(Number(postCoAuthorPct || "0") * 100))
    );

    if (!account) {
      openSignIn("Sign in to publish articles");
      return;
    }
    const title = postTitle.trim();
    const summary = postSummary.trim();
    const body = postBody.trim();
    const tags = postTags.trim();
    const coAuthor = postCoAuthor.trim();
    const citedCSV = citedPostIds.join(",");
    const citationBps = Math.min(2000, Math.max(0, Math.round(Number(citationPct || "0") * 100)));
    const useOptions = maxPerWallet > 0 || collectUntilUnix > 0;

    await runOnChainTx({
      actionTitle: "Publishing Story",
      actionSubtitle: `Minting "${title}" permanently on Gno.land`,
      successHeadline: "Story Published!",
      successMessage:
        citedPostIds.length > 0
          ? `"${title}" is now live on-chain with automatic citation royalties to ${citedPostIds.length} cited ${citedPostIds.length === 1 ? "essay" : "essays"}.`
          : `"${title}" is now permanently live on-chain and ready to be collected.`,
      primaryCtaLabel: "View My Articles",
      onPrimaryCta: () => setView({ kind: "stories" }),
      execute: () => {
        const cleanCover = postCoverUrl.trim();
        const cleanSeries = postSeriesSlug.trim();
        const needsExtra = Boolean(cleanCover || cleanSeries || postMemberFree);
        const primaryCall = useOptions
          ? {
              pkgPath: BYLINE_REALM_PATH,
              func: "PublishPostWithOptions",
              args: [
                cleanSlug,
                title,
                summary,
                body,
                tags,
                String(priceUgnot),
                String(maxSupply),
                String(maxPerWallet),
                String(collectUntilUnix),
                coAuthor,
                String(coAuthorBps),
                citedCSV,
                String(citationBps),
              ],
            }
          : citedPostIds.length > 0
            ? {
                pkgPath: BYLINE_REALM_PATH,
                func: "PublishPostWithCitations",
                args: [
                  cleanSlug,
                  title,
                  summary,
                  body,
                  tags,
                  String(priceUgnot),
                  String(maxSupply),
                  coAuthor,
                  String(coAuthorBps),
                  citedCSV,
                  String(citationBps),
                ],
              }
            : {
                pkgPath: BYLINE_REALM_PATH,
                func: "PublishPost",
                args: [
                  cleanSlug,
                  title,
                  summary,
                  body,
                  tags,
                  String(priceUgnot),
                  String(maxSupply),
                  coAuthor,
                  String(coAuthorBps),
                ],
              };
        if (!needsExtra) {
          return callBylineContract({
            caller: account.address,
            func: primaryCall.func,
            args: primaryCall.args,
            memo: `Publish ${cleanSlug}`,
          });
        }
        const predictedId = posts.reduce((mx, p) => Math.max(mx, p.id), 0) + 1;
        const calls = [primaryCall];
        if (cleanCover) {
          calls.push({ pkgPath: BYLINE_REALM_PATH, func: "SetPostCover", args: [String(predictedId), cleanCover] });
        }
        if (cleanSeries) {
          calls.push({ pkgPath: BYLINE_REALM_PATH, func: "AddPostToSeries", args: [cleanSeries, String(predictedId)] });
        }
        if (postMemberFree) {
          calls.push({ pkgPath: BYLINE_REALM_PATH, func: "SetMemberFreeCollect", args: [String(predictedId), "true"] });
        }
        return callBylineBatchContract({ caller: account.address, calls, memo: `Publish ${cleanSlug}` });
      },
      afterBroadcast: async () => {
        if (account) {
          const remaining = deleteDraft(account.address, activeDraftId);
          setDrafts(remaining);
        }
        setActiveDraftId(createDraftId());
        setDraftSavedAt(null);
        setPostTitle("");
        setPostSlug("");
        setPostSummary("");
        setPostCoverUrl("");
        setPostSeriesSlug("");
        setPostMemberFree(false);
        setPostBody("");
        setPostTags("");
        setCitedPostIds([]);
        await loadHub(true);
        setView({ kind: "stories" });
      },
      fallbackError: "Publish failed",
    });
  };

  const handleStartEditPost = async (post: ArticlePost) => {
    setEditingPost(post);
    setPostTitle(post.title);
    setPostSummary(post.summary);
    setPostSlug(post.slug);
    setPostBody(post.body || "");
    setStudioMode("write");
    setView({ kind: "studio" });
    if (!post.body) {
      try {
        const detail = await fetchPostDetail(post.id);
        if (detail?.post?.body) setPostBody(detail.post.body);
      } catch {
        // leave current body if fetch fails
      }
    }
  };

  const handleCancelEditPost = () => {
    setEditingPost(null);
    setPostTitle("");
    setPostSummary("");
    setPostSlug("");
    setPostBody("");
  };

  const handleSaveRevision = async () => {
    if (!editingPost) return;
    if (!account) {
      openSignIn("Sign in to update your article");
      return;
    }
    const title = postTitle.trim();
    const summary = postSummary.trim();
    const body = postBody.trim();
    if (!title || !body) {
      notify("err", "Title and body are required.");
      return;
    }
    const targetId = editingPost.id;
    const nextVersion = (editingPost.version ?? 1) + 1;
    await runOnChainTx({
      actionTitle: `Updating Story (v${nextVersion})`,
      actionSubtitle: `Recording new hash-chained revision for "${title}"`,
      successHeadline: `Revision v${nextVersion} Saved!`,
      successMessage: `"${title}" has been updated on-chain with a verifiable SHA-256 revision hash.`,
      primaryCtaLabel: "Read Updated Story",
      onPrimaryCta: () => setView({ kind: "post", postId: targetId }),
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "UpdatePost",
          args: [String(targetId), title, summary, body],
          memo: `Update Post #${targetId}`,
        }),
      afterBroadcast: async () => {
        setEditingPost(null);
        setPostTitle("");
        setPostSummary("");
        setPostSlug("");
        setPostBody("");
        await loadHub(true);
        const detail = await fetchPostDetail(targetId).catch(() => null);
        if (detail?.post?.body) {
          setActivePostBody(detail.post.body);
        }
        setView({ kind: "post", postId: targetId });
      },
      fallbackError: "Update post failed",
    });
  };

  const handleCopyReferral = () => {
    if (!account) {
      openSignIn("Sign in to earn 5% referral rewards");
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}?ref=${account.address}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    notify("ok", "Personal referral link copied (5% reward on paid collects)");
  };

  const handleTransferEdition = async (tokenId: number, recipient: string) => {
    if (!account) {
      notify("err", "Connect wallet to send an edition.");
      return;
    }
    await runOnChainTx({
      actionTitle: `Transferring Edition #${tokenId}`,
      actionSubtitle: `Sending to ${shortAddr(recipient)}`,
      successHeadline: "Edition Sent!",
      successMessage: `Edition #${tokenId} has been transferred on-chain to ${shortAddr(recipient)}.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "TransferFrom",
          args: [account.address, recipient, String(tokenId)],
          memo: `Transfer Edition #${tokenId}`,
        }),
      afterBroadcast: async () => {
        invalidateGnoCache();
        const updated = await fetchCollectorEditions(account.address);
        setMyCollection(updated);
      },
      fallbackError: "Transfer failed",
    });
  };

  const handleBurnEdition = async (tokenId: number) => {
    if (!account) {
      notify("err", "Connect wallet to burn an edition.");
      return;
    }
    await runOnChainTx({
      actionTitle: `Burning Edition #${tokenId}`,
      actionSubtitle: "Reclaiming on-chain AVL storage deposit",
      successHeadline: "Edition Burned!",
      successMessage: `Token #${tokenId} was burned and its on-chain storage entries were reclaimed.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "BurnEdition",
          args: [String(tokenId)],
          memo: `Burn Edition #${tokenId}`,
        }),
      afterBroadcast: async () => {
        invalidateGnoCache();
        const updated = await fetchCollectorEditions(account.address);
        setMyCollection(updated);
      },
      fallbackError: "Burn failed",
    });
  };

  const handlePostNote = async (postId: number, noteBody: string) => {
    if (!account) {
      notify("err", "Connect wallet to post a note.");
      return;
    }
    await runOnChainTx({
      actionTitle: "Posting Collector Note",
      actionSubtitle: "Signing your permanent margin note on-chain",
      successHeadline: "Note Published!",
      successMessage: "Your collector note is now permanently etched alongside this essay.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "PostNote",
          args: [String(postId), noteBody],
          memo: `Note on #${postId}`,
        }),
      afterBroadcast: async () => {
        invalidateGnoCache();
        const updated = await fetchPostNotes(postId);
        setActivePostNotes(updated);
      },
      fallbackError: "Note failed (edition required)",
    });
  };

  const handleReplyNote = async (postId: number, parentNoteId: number, noteBody: string) => {
    if (!account) {
      notify("err", "Connect wallet to reply.");
      return;
    }
    await runOnChainTx({
      actionTitle: "Posting Note Reply",
      actionSubtitle: "Attaching threaded reply on-chain",
      successHeadline: "Reply Published!",
      successMessage: "Your threaded reply is now permanently attached to the note.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "ReplyNote",
          args: [String(postId), String(parentNoteId), noteBody],
          memo: `Reply to note #${parentNoteId}`,
        }),
      afterBroadcast: async () => {
        invalidateGnoCache();
        const updated = await fetchPostNotes(postId);
        setActivePostNotes(updated);
      },
      fallbackError: "Reply failed (edition required)",
    });
  };

  const handlePinNote = async (postId: number, noteId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: noteId === 0 ? "Unpinning Note" : "Pinning Collector Note",
      actionSubtitle: "Updating featured note on-chain",
      successHeadline: noteId === 0 ? "Note Unpinned" : "Note Pinned!",
      successMessage: noteId === 0 ? "Pinned note cleared." : "Featured note pinned to top of discussion.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "PinNote",
          args: [String(postId), String(noteId)],
          memo: `Pin note #${noteId} on #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Pin update failed",
    });
  };

  const handleSetPostCover = async (postId: number, coverUrl: string) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Updating Cover Image",
      actionSubtitle: coverUrl ? "Saving HTTPS cover URL on-chain" : "Restoring deterministic SVG cover",
      successHeadline: "Cover Updated!",
      successMessage: "Article cover metadata updated on-chain.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "SetPostCover",
          args: [String(postId), coverUrl],
          memo: `Set cover on #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Cover update failed (https:// required)",
    });
  };

  const handleCreateSeries = async (slug: string, title: string, description: string) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Creating Editorial Series",
      actionSubtitle: `Registering series "${title}"`,
      successHeadline: "Series Created!",
      successMessage: `Series "${title}" is live. Assign essays from My Articles.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "CreateSeries",
          args: [slug, title, description],
          memo: `Create series ${slug}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Create series failed",
    });
  };

  const handleAddPostToSeries = async (slug: string, postId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Assigning Article to Series",
      actionSubtitle: `Adding Post #${postId} to ${slug}`,
      successHeadline: "Series Updated!",
      successMessage: `Article #${postId} added to series ${slug}.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "AddPostToSeries",
          args: [slug, String(postId)],
          memo: `Add #${postId} to ${slug}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Assign to series failed",
    });
  };

  const handlePostNoteWithQuote = async (postId: number, quote: string, noteBody: string) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Posting Margin Note",
      actionSubtitle: "Attaching quote-anchored note on-chain",
      successHeadline: "Margin Note Published!",
      successMessage: "Your quote-anchored collector note is now permanently etched on-chain.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "PostNoteWithQuote",
          args: [String(postId), quote, noteBody],
          memo: `Quote note on #${postId}`,
        }),
      afterBroadcast: async () => {
        invalidateGnoCache();
        setActivePostNotes(await fetchPostNotes(postId));
      },
      fallbackError: "Quote note failed (edition or membership required)",
    });
  };

  const handlePinPost = async (postId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: postId === 0 ? "Unpinning Featured Essay" : "Pinning Featured Essay",
      actionSubtitle: "Updating pinned essay on your Creator Hub",
      successHeadline: postId === 0 ? "Essay Unpinned" : "Essay Pinned!",
      successMessage: postId === 0 ? "Pinned essay cleared." : "Featured essay pinned to top of your Creator Hub.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "PinPost",
          args: [String(postId)],
          memo: `Pin post #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Pin post failed",
    });
  };

  const handleConfigureMembership = async (title: string, priceUgnot: number, durationDays: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Saving Membership Tier",
      actionSubtitle: priceUgnot === 0 ? "Disabling membership tier" : `${title} (${formatGnot(priceUgnot)} / ${durationDays}d)`,
      successHeadline: "Membership Updated!",
      successMessage: priceUgnot === 0 ? "Membership tier disabled." : `Season pass "${title}" is now live on-chain.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "ConfigureMembership",
          args: [title, String(priceUgnot), String(durationDays)],
          memo: `Configure membership ${title}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Membership configuration failed",
    });
  };

  const handleSubscribeCreator = async (creator: CreatorProfile) => {
    if (!account) {
      openSignIn("Sign in to subscribe", { kind: "creator", handle: creator.handle });
      return;
    }
    const price = creator.membershipPriceUgnot || 0;
    await runOnChainTx({
      actionTitle: `Subscribing to @${creator.handle}`,
      actionSubtitle: `${creator.membershipTitle || "Patron Pass"} (${formatGnot(price)})`,
      successHeadline: "Membership Active!",
      successMessage: `You are now an active member of @${creator.handle}.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "SubscribeCreator",
          args: [creator.handle],
          sendUgnot: price,
          memo: `Subscribe @${creator.handle}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
        setActiveCreatorMembers(await fetchCreatorMembers(creator.handle).catch(() => []));
      },
      fallbackError: "Subscription failed",
    });
  };

  const handleSetMemberFreeCollect = async (postId: number, enabled: boolean) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Updating Member Collect Rule",
      actionSubtitle: enabled ? "Enabling 0 GNOT collect for active members" : "Requiring standard edition price",
      successHeadline: "Collect Rule Updated!",
      successMessage: enabled ? "Active members can now collect this essay for free." : "Standard edition price restored.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          func: "SetMemberFreeCollect",
          args: [String(postId), String(enabled)],
          memo: `Member free=${enabled} #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Update member collect failed",
    });
  };

  const handleCollectSeries = async (series: ArticleSeries, chapters: ArticlePost[]) => {
    if (!account) {
      openSignIn("Sign in to collect this series");
      return;
    }
    const openChapters = chapters.filter(
      (c) => !c.collectClosed && (c.maxSupply === 0 || c.mintedCount < c.maxSupply)
    );
    if (openChapters.length === 0) {
      notify("err", "No open chapters available to collect in this series.");
      return;
    }
    const totalUgnot = openChapters.reduce((sum, c) => sum + (c.priceUgnot || 0), 0);
    await runOnChainTx({
      actionTitle: `Collecting Series "${series.title}"`,
      actionSubtitle: `${openChapters.length} chapters (${totalUgnot > 0 ? formatGnot(totalUgnot) : "Free"})`,
      successHeadline: "Series Collected!",
      successMessage: `Minted ${openChapters.length} editions from "${series.title}" in one atomic batch.`,
      primaryCtaLabel: "View Collection",
      onPrimaryCta: () => setView({ kind: "collection" }),
      execute: () =>
        callBylineBatchContract({
          caller: account.address,
          calls: openChapters.map((c) => ({
            pkgPath: BYLINE_REALM_PATH,
            func: "CollectPost",
            args: [String(c.id), referrerInput],
            sendUgnot: c.priceUgnot > 0 ? c.priceUgnot : undefined,
          })),
          memo: `Collect series ${series.slug}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
        setMyCollection(await fetchCollectorEditions(account.address));
      },
      fallbackError: "Series collect failed",
    });
  };

  const handleCollectIssue = async (issue: PressIssue) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Collecting Curated Issue",
      actionSubtitle: `Minting "${issue.title}" on Gno.land`,
      successHeadline: "Issue Collected!",
      successMessage: `You now own the curated issue "${issue.title}" on-chain.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_PRESS_PATH,
          func: "CollectIssue",
          args: [String(issue.id)],
          sendUgnot: issue.priceUgnot,
          memo: `Collect Issue #${issue.id}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Collect issue failed",
    });
  };

  const handleClaimPerk = async (perk: CollectorPerk) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Claiming Collector Perk",
      actionSubtitle: `Verifying on-chain ownership for "${perk.title}"`,
      successHeadline: "Perk Claimed!",
      successMessage: `You unlocked "${perk.title}" as a verified Byline collector.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_PERKS_PATH,
          func: "ClaimPerk",
          args: [String(perk.id)],
          memo: `Claim Perk #${perk.id}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Claim failed (hold edition or tip creator)",
    });
  };

  const handleListEdition = async (tokenId: number, priceGnot: string) => {
    if (!account) {
      notify("err", "Connect wallet to list an edition.");
      return;
    }
    const priceUgnot = Math.round(Number(priceGnot) * 1_000_000);
    if (!Number.isFinite(priceUgnot) || priceUgnot <= 0) {
      notify("err", "Enter a valid positive GNOT price.");
      return;
    }
    const mAddr = marketStats?.marketAddr || (await fetchMarketAddress().catch(() => "")) || BYLINE_MARKET_PATH;
    await runOnChainTx({
      actionTitle: `Listing Edition #${tokenId}`,
      actionSubtitle: `Approving Market & listing for ${priceGnot} GNOT`,
      successHeadline: "Edition Listed!",
      successMessage: `Token #${tokenId} is now listed on the Secondary Market for ${priceGnot} GNOT.`,
      primaryCtaLabel: "View Market",
      onPrimaryCta: () => setView({ kind: "market" }),
      execute: () =>
        callBylineBatchContract({
          caller: account.address,
          calls: [
            { pkgPath: BYLINE_REALM_PATH, func: "Approve", args: [mAddr, String(tokenId)] },
            { pkgPath: BYLINE_MARKET_PATH, func: "ListEdition", args: [String(tokenId), String(priceUgnot)] },
          ],
          memo: `List Edition #${tokenId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Listing failed",
    });
  };

  const handleBuyListing = async (listing: MarketListing) => {
    if (!account) {
      openSignIn("Sign in to buy editions", { kind: "market" });
      return;
    }
    await runOnChainTx({
      actionTitle: `Buying Token #${listing.tokenId}`,
      actionSubtitle: `${formatGnot(listing.priceUgnot)} (90% seller, 10% perpetual 2-hop royalty)`,
      successHeadline: "Edition Purchased!",
      successMessage: `Token #${listing.tokenId} transferred to your wallet with 10% perpetual royalty streamed.`,
      primaryCtaLabel: "View Collection",
      onPrimaryCta: () => setView({ kind: "collection" }),
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "BuyEdition",
          args: [String(listing.tokenId)],
          sendUgnot: listing.priceUgnot,
          memo: `Buy Edition #${listing.tokenId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
        const updated = await fetchCollectorEditions(account.address);
        setMyCollection(updated);
      },
      fallbackError: "Purchase failed",
    });
  };

  const handleCancelListing = async (tokenId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Cancelling Listing #${tokenId}`,
      actionSubtitle: "Removing listing from AVL market storage",
      successHeadline: "Listing Cancelled",
      successMessage: `Token #${tokenId} was removed from the secondary market.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "CancelListing",
          args: [String(tokenId)],
          memo: `Cancel Listing #${tokenId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Cancel listing failed",
    });
  };

  const handleUpdateListingPrice = async (tokenId: number, newPriceUgnot: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Repricing Token #${tokenId}`,
      actionSubtitle: `Updating ask price to ${formatGnot(newPriceUgnot)}`,
      successHeadline: "Listing Repriced!",
      successMessage: `Token #${tokenId} is now listed for ${formatGnot(newPriceUgnot)}.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "UpdateListingPrice",
          args: [String(tokenId), String(newPriceUgnot)],
          memo: `Reprice #${tokenId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Reprice failed",
    });
  };

  const handleMakeOffer = async (tokenId: number, priceUgnot: number) => {
    if (!account) {
      openSignIn("Sign in to make an offer", { kind: "market" });
      return;
    }
    await runOnChainTx({
      actionTitle: `Escrowing Offer on #${tokenId}`,
      actionSubtitle: `Locking ${formatGnot(priceUgnot)} in market escrow`,
      successHeadline: "Offer Placed!",
      successMessage: `Your ${formatGnot(priceUgnot)} offer on Token #${tokenId} is live.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "MakeOffer",
          args: [String(tokenId)],
          sendUgnot: priceUgnot,
          memo: `Offer on #${tokenId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Offer failed",
    });
  };

  const handleCancelOffer = async (offerId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Cancelling Offer #${offerId}`,
      actionSubtitle: "Refunding escrowed GNOT to your wallet",
      successHeadline: "Offer Cancelled",
      successMessage: "Escrowed GNOT refunded to your wallet.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "CancelOffer",
          args: [String(offerId)],
          memo: `Cancel Offer #${offerId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Cancel offer failed",
    });
  };

  const handleAcceptOffer = async (offerId: number, tokenId: number) => {
    if (!account) return;
    const mAddr = marketStats?.marketAddr || (await fetchMarketAddress().catch(() => "")) || BYLINE_MARKET_PATH;
    await runOnChainTx({
      actionTitle: `Accepting Offer #${offerId}`,
      actionSubtitle: "Approving market & settling 90/10 perpetual royalty",
      successHeadline: "Offer Accepted!",
      successMessage: `Token #${tokenId} transferred with 90% proceeds to you and 10% perpetual royalty.`,
      execute: () =>
        callBylineBatchContract({
          caller: account.address,
          calls: [
            {
              pkgPath: BYLINE_REALM_PATH,
              func: "Approve",
              args: [mAddr, String(tokenId)],
            },
            {
              pkgPath: BYLINE_MARKET_PATH,
              func: "AcceptOffer",
              args: [String(offerId)],
            },
          ],
          memo: `Accept Offer #${offerId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
        const updated = await fetchCollectorEditions(account.address);
        setMyCollection(updated);
      },
      fallbackError: "Accept offer failed",
    });
  };

  const handleMakePostOffer = async (postId: number, priceUgnot: number) => {
    if (!account) {
      openSignIn("Sign in to place a floor offer", { kind: "market" });
      return;
    }
    await runOnChainTx({
      actionTitle: `Escrowing Floor Bid on #${postId}`,
      actionSubtitle: `Locking ${formatGnot(priceUgnot)} for any edition of #${postId}`,
      successHeadline: "Floor Offer Placed!",
      successMessage: `Your ${formatGnot(priceUgnot)} article-wide floor bid on #${postId} is live.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "MakePostOffer",
          args: [String(postId)],
          sendUgnot: priceUgnot,
          memo: `Floor offer on #${postId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Floor offer failed",
    });
  };

  const handleCancelPostOffer = async (offerId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Cancelling Floor Offer #${offerId}`,
      actionSubtitle: "Refunding escrowed GNOT to your wallet",
      successHeadline: "Floor Offer Cancelled",
      successMessage: "Escrowed GNOT refunded to your wallet.",
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_MARKET_PATH,
          func: "CancelPostOffer",
          args: [String(offerId)],
          memo: `Cancel post offer #${offerId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Cancel floor offer failed",
    });
  };

  const handleAcceptPostOffer = async (offerId: number, tokenId: number) => {
    if (!account) return;
    const mAddr = marketStats?.marketAddr || (await fetchMarketAddress().catch(() => "")) || BYLINE_MARKET_PATH;
    await runOnChainTx({
      actionTitle: `Accepting Floor Offer #${offerId}`,
      actionSubtitle: `Approving market & settling Token #${tokenId} (90/10 royalty)`,
      successHeadline: "Floor Offer Accepted!",
      successMessage: `Token #${tokenId} sold with 90% proceeds to you and 10% perpetual royalty.`,
      execute: () =>
        callBylineBatchContract({
          caller: account.address,
          calls: [
            { pkgPath: BYLINE_REALM_PATH, func: "Approve", args: [mAddr, String(tokenId)] },
            { pkgPath: BYLINE_MARKET_PATH, func: "AcceptPostOffer", args: [String(offerId), String(tokenId)] },
          ],
          memo: `Accept post offer #${offerId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
        setMyCollection(await fetchCollectorEditions(account.address));
      },
      fallbackError: "Accept floor offer failed",
    });
  };

  const handleCreateBounty = async (params: {
    title: string;
    brief: string;
    tagsCsv: string;
    rewardGnot: string;
  }) => {
    if (!account) {
      openSignIn("Sign in to post a research bounty", { kind: "bounties" });
      return;
    }
    const rewardUgnot = Math.round(Number(params.rewardGnot) * 1_000_000);
    if (!Number.isFinite(rewardUgnot) || rewardUgnot <= 0) {
      notify("err", "Reward must be positive GNOT.");
      return;
    }
    await runOnChainTx({
      actionTitle: "Escrowing Research Bounty",
      actionSubtitle: `${params.rewardGnot} GNOT locked on-chain`,
      successHeadline: "Bounty Posted!",
      successMessage: `"${params.title}" is now open with ${params.rewardGnot} GNOT escrowed.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_BOUNTIES_PATH,
          func: "CreateBounty",
          args: [params.title, params.brief, params.tagsCsv],
          sendUgnot: rewardUgnot,
          memo: `Create Bounty`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Create bounty failed",
    });
  };

  const handleSubmitBountyArticle = async (bountyId: number, postId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Submitting Article #${postId}`,
      actionSubtitle: `Linking essay to Bounty #${bountyId}`,
      successHeadline: "Article Submitted!",
      successMessage: `Post #${postId} was submitted to Bounty #${bountyId}.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_BOUNTIES_PATH,
          func: "SubmitArticle",
          args: [String(bountyId), String(postId)],
          memo: `Submit Bounty #${bountyId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Submission failed",
    });
  };

  const handleAwardBounty = async (bountyId: number, postId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Awarding Bounty #${bountyId}`,
      actionSubtitle: `Streaming reward to Post #${postId} + 2-hop citations`,
      successHeadline: "Bounty Awarded!",
      successMessage: `Escrowed GNOT was paid atomically to Post #${postId} and its upstream citations.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_BOUNTIES_PATH,
          func: "AwardBounty",
          args: [String(bountyId), String(postId)],
          memo: `Award Bounty #${bountyId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Award bounty failed",
    });
  };

  const handleCancelBounty = async (bountyId: number) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: `Cancelling Bounty #${bountyId}`,
      actionSubtitle: "Refunding escrowed GNOT to sponsor",
      successHeadline: "Bounty Cancelled",
      successMessage: `Escrowed GNOT for Bounty #${bountyId} was refunded.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_BOUNTIES_PATH,
          func: "CancelBounty",
          args: [String(bountyId)],
          memo: `Cancel Bounty #${bountyId}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Cancel bounty failed",
    });
  };

  const handleCreatePublication = async (params: {
    slug: string;
    title: string;
    description: string;
    editorCutPct: number;
  }) => {
    if (!account) return;
    const cutBps = Math.min(5000, Math.max(0, Math.round(params.editorCutPct * 100)));
    await runOnChainTx({
      actionTitle: "Launching Publication",
      actionSubtitle: `Registering "${params.title}" on Gno.land`,
      successHeadline: "Publication Launched!",
      successMessage: `"${params.title}" is now live on-chain. You can start bundling essays into curated issues.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_PRESS_PATH,
          func: "CreatePublication",
          args: [params.slug, params.title, params.description, String(cutBps)],
          memo: `Create Publication ${params.slug}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Create publication failed",
    });
  };

  const handlePublishIssue = async (params: {
    pubSlug: string;
    title: string;
    postIds: number[];
    priceGnot: number;
  }) => {
    if (!account) return;
    const priceUgnot = Math.max(0, Math.round(params.priceGnot * 1_000_000));
    await runOnChainTx({
      actionTitle: "Publishing Curated Issue",
      actionSubtitle: `Bundling ${params.postIds.length} essays into "${params.title}"`,
      successHeadline: "Issue Published!",
      successMessage: `"${params.title}" is now live and collectible with automatic on-chain revenue splits.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_PRESS_PATH,
          func: "PublishIssue",
          args: [params.pubSlug, params.title, params.postIds.join(","), String(priceUgnot)],
          memo: `Publish Issue ${params.title}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Publish issue failed",
    });
  };

  const handleCreatePerk = async (params: {
    postId: number;
    title: string;
    description: string;
  }) => {
    if (!account) return;
    await runOnChainTx({
      actionTitle: "Creating Collector Perk",
      actionSubtitle: `Linking "${params.title}" to Essay #${params.postId}`,
      successHeadline: "Perk Created!",
      successMessage: `"${params.title}" is now live for verified collectors and supporters to claim on-chain.`,
      execute: () =>
        callBylineContract({
          caller: account.address,
          pkgPath: BYLINE_PERKS_PATH,
          func: "CreatePerk",
          args: [String(params.postId), params.title, params.description],
          memo: `Create Perk ${params.title}`,
        }),
      afterBroadcast: async () => {
        await loadHub(true);
      },
      fallbackError: "Create perk failed",
    });
  };

  const gnowebRealmUrl = `${GNOWEB_BASE_URL}/${BYLINE_REALM_PATH.replace(/^gno\.land\//, "")}`;

  const activityItems = useMemo(() => {
    if (!account) return [] as Array<{ id: string; title: string; detail: string; onClick: () => void }>;
    const items: Array<{ id: string; title: string; detail: string; onClick: () => void }> = [];
    const ownedSet = new Set(myCollection.map((c) => c.edition.tokenId));
    const myPostIds = new Set(myPublishedPosts.map((p) => p.id));

    marketOffers
      .filter((o) => ownedSet.has(o.tokenId))
      .forEach((o) => {
        items.push({
          id: `offer-${o.id}`,
          title: `Offer on Token #${o.tokenId}: ${formatGnot(o.priceUgnot)}`,
          detail: `${o.postTitle} from ${shortAddr(o.bidder)}`,
          onClick: () => setView({ kind: "market" }),
        });
      });

    posts
      .filter(
        (p) =>
          p.authorAddr !== account.address &&
          (p.citedPostIds || []).some((cid) => myPostIds.has(cid))
      )
      .forEach((p) => {
        items.push({
          id: `cite-${p.id}`,
          title: `@${p.authorHandle} cited your essay`,
          detail: p.title,
          onClick: () => setView({ kind: "post", postId: p.id }),
        });
      });

    myPublishedPosts
      .filter((p) => p.mintedCount > 0)
      .slice(0, 4)
      .forEach((p) => {
        items.push({
          id: `collect-${p.id}-${p.mintedCount}`,
          title: `${p.mintedCount} edition${p.mintedCount === 1 ? "" : "s"} collected`,
          detail: `${p.title} (${formatGnot(p.totalEarnedUgnot)} earned)`,
          onClick: () => setView({ kind: "post", postId: p.id }),
        });
      });

    return items.slice(0, 8);
  }, [account, myCollection, myPublishedPosts, marketOffers, posts]);

  const unreadActivityCount = Math.max(0, activityItems.length - activitySeenCount);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] transition-colors duration-200">
      {/* Minimal Editorial Navigation */}
      {!focusMode && (
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3.5 sm:gap-4 sm:px-6">
          <button
            type="button"
            onClick={() => setView({ kind: "landing" })}
            className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-80 cursor-pointer shrink-0"
          >
            <svg width="24" height="24" viewBox="0 0 256 256" aria-hidden="true">
              <path
                fillRule="evenodd"
                fill="currentColor"
                d="M 60 32 L 104 54 L 104 92.4 A 68 68 0 1 1 60 156 Z M 128 128 A 28 28 0 1 0 128 184 A 28 28 0 1 0 128 128 Z"
              />
            </svg>
            <span className="font-display text-2xl font-semibold tracking-tight text-[var(--fg)]">
              Byline
            </span>
          </button>

          {/* Search bar on Explore */}
          <div className="hidden md:flex flex-1 max-w-sm items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2">
            <Search className="h-4 w-4 text-[var(--muted)] shrink-0" />
            <input
              type="text"
              placeholder="Search articles, topics, or @creators"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (view.kind !== "explore") setView({ kind: "explore" });
              }}
              className="w-full bg-transparent text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/70 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette"
              className="shrink-0 rounded-md border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
            >
              Ctrl+K
            </button>
          </div>

          <nav className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => setView({ kind: "explore" })}
              className={`rounded-xl px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:px-3.5 ${
                view.kind === "explore"
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              Explore
            </button>

            <button
              type="button"
              onClick={() => setView({ kind: "press" })}
              className={`hidden sm:inline-flex rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                view.kind === "press"
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              Issues
            </button>

            <button
              type="button"
              onClick={() => setView({ kind: "market" })}
              className={`hidden lg:inline-flex rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                view.kind === "market"
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              Market
            </button>

            <button
              type="button"
              onClick={() => setView({ kind: "bounties" })}
              className={`hidden lg:inline-flex rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                view.kind === "bounties"
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              Bounties
            </button>

            <button
              type="button"
              onClick={() => setView({ kind: "docs", section: "quickstart" })}
              className={`hidden md:inline-flex rounded-xl px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                view.kind === "docs"
                  ? "bg-[var(--surface-subtle)] text-[var(--fg)]"
                  : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              Docs
            </button>

            <button
              type="button"
              onClick={openWrite}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer sm:px-3.5 ${
                view.kind === "studio" && studioMode === "write"
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--border-strong)]"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Write
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {account && (
              <div className="relative">
                <button
                  type="button"
                  aria-label="Activity notifications"
                  onClick={() => {
                    setActivityOpen((o) => {
                      const next = !o;
                      if (next) {
                        setActivitySeenCount(activityItems.length);
                        try {
                          localStorage.setItem(
                            "byline-activity-seen-v1",
                            String(activityItems.length)
                          );
                        } catch {
                          // ignore
                        }
                      }
                      return next;
                    });
                  }}
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
                >
                  <Bell className="h-4 w-4" />
                  {unreadActivityCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10px] font-semibold text-[var(--accent-fg)]">
                      {unreadActivityCount}
                    </span>
                  )}
                </button>
                <AnimatePresence>
                  {activityOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setActivityOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-xl"
                      >
                        <div className="border-b border-[var(--border)] px-3.5 py-2.5 text-xs font-semibold text-[var(--fg)]">
                          On-Chain Activity
                        </div>
                        {activityItems.length === 0 ? (
                          <div className="px-3.5 py-6 text-center text-xs text-[var(--muted)]">
                            No recent activity for this wallet.
                          </div>
                        ) : (
                          <div className="max-h-72 divide-y divide-[var(--border)] overflow-y-auto">
                            {activityItems.map((act) => (
                              <button
                                key={act.id}
                                type="button"
                                onClick={() => {
                                  setActivityOpen(false);
                                  act.onClick();
                                }}
                                className="block w-full px-3.5 py-2.5 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                              >
                                <div className="text-xs font-medium text-[var(--fg)]">
                                  {act.title}
                                </div>
                                <div className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                                  {act.detail}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            )}

            {account ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setWalletMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--fg)] px-3.5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 cursor-pointer"
                >
                  <Wallet className="h-3.5 w-3.5" />
                  <span className="font-mono">{shortAddr(account.address)}</span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-75" />
                </button>

                <AnimatePresence>
                  {walletMenuOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setWalletMenuOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.97 }}
                        transition={{ duration: 0.14 }}
                        className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] py-1.5 shadow-xl"
                      >
                        <button
                          type="button"
                          onClick={openProfileEditor}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <User className="h-3.5 w-3.5 text-[var(--muted)]" />
                          Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWalletMenuOpen(false);
                            setView({ kind: "stories" });
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5 text-[var(--muted)]" />
                          My Articles
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setWalletMenuOpen(false);
                            setView({ kind: "collection" });
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <Wallet className="h-3.5 w-3.5 text-[var(--muted)]" />
                          Collection
                        </button>
                        <div className="my-1 border-t border-[var(--border)]" />
                        <button
                          type="button"
                          onClick={() => {
                            setWalletMenuOpen(false);
                            handleConnect();
                          }}
                          className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-[var(--error)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          Log out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openSignIn("Sign in to Byline")}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--fg)] px-3.5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </button>
            )}
          </nav>
        </div>
      </header>
      )}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        posts={posts}
        creators={creators}
        series={seriesList}
        listings={marketListings}
        bounties={bounties}
        onOpenPost={(postId) => setView({ kind: "post", postId })}
        onOpenCreator={(handle) => setView({ kind: "creator", handle })}
        onNavigate={(dest) => {
          if (dest === "studio") openWrite();
          else if (dest === "docs") setView({ kind: "docs", section: "quickstart" });
          else setView({ kind: dest });
        }}
        onToggleTheme={toggleTheme}
      />

      {/* Toast with smooth entrance & exit */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.text}
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-20 right-6 z-50 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-xs font-medium"
            style={{ boxShadow: "var(--shadow-md)" }}
          >
            <span className={toast.kind === "ok" ? "text-[var(--accent)]" : "text-[var(--error)]"}>
              {toast.text}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content with smooth page transition */}
      <main
        className={`mx-auto px-5 py-8 sm:px-6 sm:py-10 ${
          view.kind === "studio" && studioMode === "write"
            ? "w-full lg:w-[80vw] lg:max-w-[80vw]"
            : "max-w-6xl"
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={
              view.kind === "creator"
                ? `creator-${view.handle}`
                : view.kind === "post"
                  ? `post-${view.postId ?? `${view.handle}-${view.slug}`}`
                  : view.kind
            }
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          >
        {view.kind === "landing" && (
          <LandingView
            posts={posts}
            creators={creators}
            isDark={isDark}
            gnowebUrl={gnowebRealmUrl}
            onExplore={() => setView({ kind: "explore" })}
            onStartWriting={openWrite}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onOpenCreator={(handle) => setView({ kind: "creator", handle })}
            onQuickCollect={(post) => {
              if (requireWallet("collect editions")) setCollectTarget(post);
            }}
          />
        )}

        {view.kind === "explore" && (
          <ExploreView
            posts={posts}
            creators={creators}
            searchQuery={searchQuery}
            followingHandles={followingHandles}
            mutedHandles={mutedHandles}
            isAuthenticated={Boolean(account)}
            onClearMuted={() => setMutedHandles(clearMutedHandles())}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onOpenCreator={(handle) => setView({ kind: "creator", handle })}
            onQuickCollect={(post) => {
              if (requireWallet("collect editions")) setCollectTarget(post);
            }}
          />
        )}

        {view.kind === "market" && (
          <MarketView
            listings={marketListings}
            offers={marketOffers}
            postOffers={marketPostOffers}
            saleHistory={marketSaleHistory}
            posts={posts}
            ownedEditions={myCollection}
            ownedTokenIds={myCollection.map((c) => c.edition.tokenId)}
            stats={marketStats}
            viewerAddr={account?.address || ""}
            isDark={isDark}
            busy={busy}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onBuyListing={handleBuyListing}
            onCancelListing={handleCancelListing}
            onUpdateListingPrice={handleUpdateListingPrice}
            onMakeOffer={handleMakeOffer}
            onCancelOffer={handleCancelOffer}
            onAcceptOffer={handleAcceptOffer}
            onMakePostOffer={handleMakePostOffer}
            onCancelPostOffer={handleCancelPostOffer}
            onAcceptPostOffer={handleAcceptPostOffer}
            onGoCollection={() => setView({ kind: "collection" })}
            onExplore={() => setView({ kind: "explore" })}
          />
        )}

        {view.kind === "bounties" && (
          <BountiesView
            bounties={bounties}
            stats={bountyStats}
            myPosts={myPublishedPosts}
            viewerAddr={account?.address || ""}
            busy={busy}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onCreateBounty={handleCreateBounty}
            onSubmitArticle={handleSubmitBountyArticle}
            onAwardBounty={handleAwardBounty}
            onCancelBounty={handleCancelBounty}
          />
        )}

        {view.kind === "stories" &&
          (account ? (
            <MyArticlesView
              creator={myCreator}
              posts={myPublishedPosts}
              coAuthoredPosts={posts.filter((p) => p.coAuthor === account.address)}
              series={seriesList.filter((s) => myCreator && s.authorHandle === myCreator.handle)}
              onOpenPost={(postId) => setView({ kind: "post", postId })}
              onEditPost={handleStartEditPost}
              onWriteNew={() => {
                handleCancelEditPost();
                openWrite();
              }}
              onEditProfile={openProfileEditor}
              onOpenPublicProfile={(handle) => setView({ kind: "creator", handle })}
              onCloseCollecting={handleCloseCollecting}
              onLoadCollectors={fetchPostCollectors}
              onCreateSeries={handleCreateSeries}
              onAddPostToSeries={handleAddPostToSeries}
              onSetPostCover={handleSetPostCover}
              onConfigureMembership={handleConfigureMembership}
              onLoadMembers={fetchCreatorMembers}
              onPinPost={handlePinPost}
              onSetMemberFreeCollect={handleSetMemberFreeCollect}
            />
          ) : (
            <div className="py-12">
              <WalletGate
                title="Sign in to view your articles"
                description="Connect your wallet to see articles you have published and track your earnings."
                onConnect={() => openSignIn("Sign in to view your articles", { kind: "stories" })}
              />
            </div>
          ))}

        {view.kind === "collection" &&
          (account ? (
            <CollectionView
              items={myCollection}
              savedPosts={savedPosts}
              highlights={highlights}
              saleHistory={marketSaleHistory}
              ownerAddr={account.address}
              isDark={isDark}
              busy={busy}
              onOpenPost={(postId) => setView({ kind: "post", postId })}
              onToggleBookmark={handleToggleBookmark}
              onRemoveHighlight={(id) => setHighlights(removeHighlight(account.address, id))}
              onVerifyEdition={fetchVerifyEdition}
              onTransfer={handleTransferEdition}
              onListForSale={handleListEdition}
              onBurn={handleBurnEdition}
              onExplore={() => setView({ kind: "explore" })}
            />
          ) : (
            <div className="py-12">
              <WalletGate
                title="Sign in to view your collection"
                description="Connect your wallet to see editions you own and send them to friends."
                onConnect={() => openSignIn("Sign in to view your collection")}
              />
            </div>
          ))}

        {view.kind === "press" && (
          <PressView
            publications={publications}
            issues={issues}
            perks={perks}
            posts={posts}
            creatorHandle={myCreator?.handle || null}
            isAuthenticated={Boolean(account)}
            onConnect={() => openSignIn("Sign in to collect or publish issues & perks")}
            onSetupProfile={openProfileEditor}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onOpenCreator={(handle) => setView({ kind: "creator", handle })}
            onCollectIssue={handleCollectIssue}
            onClaimPerk={handleClaimPerk}
            onCreatePublication={handleCreatePublication}
            onPublishIssue={handlePublishIssue}
            onCreatePerk={handleCreatePerk}
          />
        )}

        {view.kind === "post" && !activePost && (
          <div className="mx-auto max-w-[720px] py-20 text-center text-sm text-[var(--muted)]">
            Loading article...
          </div>
        )}

        {view.kind === "post" && activePost && (
          <ArticleReaderView
            post={activePost}
            author={activePostAuthor}
            allPosts={posts}
            notes={activePostNotes}
            series={
              activePost.seriesSlug
                ? seriesList.find((s) => s.slug === activePost.seriesSlug) || null
                : null
            }
            body={activePostBody || activePost.body || activePost.summary}
            gnowebUrl={`${gnowebRealmUrl}:post/${activePost.id}`}
            postPerks={perks.filter((pk) => pk.postId === activePost.id)}
            floorPriceUgnot={
              marketListings
                .filter((l) => l.postId === activePost.id)
                .reduce((min, l) => (min === 0 || l.priceUgnot < min ? l.priceUgnot : min), 0) || null
            }
            memberAddrs={activeCreatorMembers.map((m) => m.member)}
            focusMode={focusMode}
            isAuthenticated={Boolean(account)}
            isAuthor={Boolean(account && account.address === activePost.authorAddr)}
            canPostNote={Boolean(
              account &&
                (account.address === activePost.authorAddr ||
                  myCollection.some((item) => item.edition.postId === activePost.id) ||
                  activeCreatorMembers.some((m) => m.member === account.address))
            )}
            isBookmarked={bookmarkedIds.includes(activePost.id)}
            onToggleBookmark={() => handleToggleBookmark(activePost.id)}
            onToggleFocus={() => setFocusMode((f) => !f)}
            onClaimPerk={async (perkId) => {
              const found = perks.find((pk) => pk.id === perkId);
              if (found) await handleClaimPerk(found);
            }}
            onOpenMarket={() => setView({ kind: "market" })}
            onConnect={() => openSignIn("Sign in to leave a collector note")}
            onBack={() => setView({ kind: "explore" })}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onOpenCreator={(handle) => setView({ kind: "creator", handle })}
            onOpenCollect={() => {
              if (requireWallet("collect editions")) setCollectTarget(activePost);
            }}
            onOpenTip={() => {
              if (requireWallet("tip creators") && activePostAuthor) setTipTarget(activePostAuthor);
            }}
            onCopyReferral={handleCopyReferral}
            onPostNote={(noteBody) => handlePostNote(activePost.id, noteBody)}
            onPostNoteWithQuote={(quote, noteBody) =>
              handlePostNoteWithQuote(activePost.id, quote, noteBody)
            }
            onReplyNote={(parentId, replyBody) =>
              handleReplyNote(activePost.id, parentId, replyBody)
            }
            onPinNote={(noteId) => handlePinNote(activePost.id, noteId)}
            onCollectSeries={handleCollectSeries}
            onCiteQuote={handleCiteQuote}
            onSaveHighlight={(quote) => {
              const next = addHighlight(account?.address, {
                postId: activePost.id,
                postTitle: activePost.title,
                authorHandle: activePost.authorHandle,
                quote,
              });
              setHighlights(next);
              notify("ok", "Highlight saved to Reading Library");
            }}
          />
        )}

        {view.kind === "creator" && !activeCreator && hubLoading && (
          <div className="mx-auto max-w-4xl py-20 text-center text-sm text-[var(--muted)]">
            Loading creator profile...
          </div>
        )}

        {view.kind === "creator" && activeCreator && (
          <CreatorHubView
            creator={activeCreator}
            posts={activeCreatorPosts}
            tips={activeCreatorTips}
            series={seriesList.filter((s) => s.authorHandle === activeCreator.handle)}
            collectedEditions={activeCreatorCollected}
            coAuthoredPosts={posts.filter((p) => p.coAuthor === activeCreator.owner)}
            gnowebUrl={`${gnowebRealmUrl}:@${activeCreator.handle}`}
            isOwner={Boolean(account && account.address === activeCreator.owner)}
            isFollowing={followingHandles.includes(activeCreator.handle)}
            isActiveMember={Boolean(account && activeCreatorMembers.some((m) => m.member === account.address))}
            isMuted={mutedHandles.includes(activeCreator.handle)}
            followBusy={followBusy}
            onBack={() => setView({ kind: "explore" })}
            onEditProfile={openProfileEditor}
            onToggleFollow={() => handleToggleFollow(activeCreator.handle)}
            onToggleMute={() => setMutedHandles(toggleMutedHandle(activeCreator.handle))}
            onSubscribeCreator={() => handleSubscribeCreator(activeCreator)}
            onPinPost={handlePinPost}
            onLoadFollowers={fetchFollowers}
            onOpenPost={(postId) => setView({ kind: "post", postId })}
            onQuickCollect={(post) => {
              if (requireWallet("collect editions")) setCollectTarget(post);
            }}
            onOpenTip={() => {
              if (requireWallet("tip creators")) setTipTarget(activeCreator);
            }}
          />
        )}

        {view.kind === "docs" && (
          <DocsView
            section={view.section}
            onSelectSection={(sec) => setView({ kind: "docs", section: sec })}
            onOpenExplore={() => setView({ kind: "explore" })}
            onOpenStudio={openWrite}
          />
        )}

        {view.kind === "studio" &&
          (account ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-4xl py-20 text-center text-sm text-[var(--muted)]">
                  Loading editor...
                </div>
              }
            >
              <StudioView
                mode={studioMode}
                hasExistingProfile={Boolean(myCreator)}
                onViewPublicProfile={
                  myCreator ? () => setView({ kind: "creator", handle: myCreator.handle }) : undefined
                }
                accountAddr={account.address}
                isDark={isDark}
                busy={busy}
                allPosts={posts}
                editingPost={editingPost}
                onCancelEdit={handleCancelEditPost}
                onSaveRevision={handleSaveRevision}
                drafts={drafts}
                activeDraftId={activeDraftId}
                draftSavedAt={draftSavedAt}
                onSelectDraft={handleSelectDraft}
                onNewDraft={handleNewDraft}
                onDeleteDraft={handleDeleteDraft}
                onExportMarkdown={handleExportMarkdown}
                handleInput={handleInput}
                setHandleInput={setHandleInput}
                displayNameInput={displayNameInput}
                setDisplayNameInput={setDisplayNameInput}
                bioInput={bioInput}
                setBioInput={setBioInput}
                linksInput={linksInput}
                setLinksInput={setLinksInput}
                onSaveProfile={handleRegisterProfile}
                postTitle={postTitle}
                setPostTitle={setPostTitle}
                postSlug={postSlug}
                setPostSlug={setPostSlug}
                postSummary={postSummary}
                setPostSummary={setPostSummary}
                postBody={postBody}
                setPostBody={setPostBody}
                postTags={postTags}
                setPostTags={setPostTags}
                postPriceGnot={postPriceGnot}
                setPostPriceGnot={setPostPriceGnot}
                postMaxSupply={postMaxSupply}
                setPostMaxSupply={setPostMaxSupply}
                postMaxPerWallet={postMaxPerWallet}
                setPostMaxPerWallet={setPostMaxPerWallet}
                postCollectWindowHours={postCollectWindowHours}
                setPostCollectWindowHours={setPostCollectWindowHours}
                postCoverUrl={postCoverUrl}
                setPostCoverUrl={setPostCoverUrl}
                postSeriesSlug={postSeriesSlug}
                setPostSeriesSlug={setPostSeriesSlug}
                postMemberFree={postMemberFree}
                setPostMemberFree={setPostMemberFree}
                mySeries={seriesList.filter((s) => myCreator && s.authorHandle === myCreator.handle)}
                postCoAuthor={postCoAuthor}
                setPostCoAuthor={setPostCoAuthor}
                postCoAuthorPct={postCoAuthorPct}
                setPostCoAuthorPct={setPostCoAuthorPct}
                citedPostIds={citedPostIds}
                setCitedPostIds={setCitedPostIds}
                citationPct={citationPct}
                setCitationPct={setCitationPct}
                onPublishPost={handlePublishPost}
              />
            </Suspense>
          ) : (
            <div className="py-12">
              <WalletGate
                title="Sign in to write & publish"
                description="Connect your wallet to claim your @handle, edit your links, and publish collectible articles."
                onConnect={() => openSignIn("Sign in to write & publish", { kind: "studio" })}
              />
            </div>
          ))}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Editorial Footer with Docs & Legal Links */}
      <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-sm font-semibold text-[var(--fg)]">Byline</span>
            <span>·</span>
            <span>Permanent on-chain publishing on Gno.land</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => setView({ kind: "docs", section: "quickstart" })} className="hover:text-[var(--fg)] cursor-pointer">
              Docs
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "contracts" })} className="hover:text-[var(--fg)] cursor-pointer">
              Contracts
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "security" })} className="hover:text-[var(--fg)] cursor-pointer">
              Security
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "terms" })} className="hover:text-[var(--fg)] cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "privacy" })} className="hover:text-[var(--fg)] cursor-pointer">
              Privacy
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "cookies" })} className="hover:text-[var(--fg)] cursor-pointer">
              Cookies
            </button>
            <button type="button" onClick={() => setView({ kind: "docs", section: "legal" })} className="hover:text-[var(--fg)] cursor-pointer">
              Legal
            </button>
            <a
              href="https://github.com/shoaround/Byline"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[var(--fg)]"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>

      {/* Sign In Benefits Modal */}
      <SignInModal
        open={signInModal.open}
        reason={signInModal.reason}
        onClose={() => setSignInModal({ open: false })}
        onSignIn={handleConnect}
      />

      {/* Collect Edition Modal */}
      <AnimatePresence>
        {collectModalPost && (
          <CollectModal
            key="collect-modal"
            open={Boolean(collectModalPost)}
            onClose={() => setCollectTarget(null)}
            post={collectModalPost}
            editions={collectModalEditions}
            collectorAddr={account?.address || "g1yourwallet000000000000000000"}
            walletMintedCount={walletMintedCount}
            quantity={collectQuantity}
            setQuantity={setCollectQuantity}
            giftRecipient={giftRecipient}
            setGiftRecipient={setGiftRecipient}
            referrerInput={referrerInput}
            setReferrerInput={setReferrerInput}
            onCollect={handleCollect}
            busy={busy}
            isDark={isDark}
          />
        )}
      </AnimatePresence>

      {/* Tip Creator Modal */}
      <AnimatePresence>
        {tipTarget && (
          <TipModal
            key="tip-modal"
            open={Boolean(tipTarget)}
            onClose={() => setTipTarget(null)}
            creator={tipTarget}
            tipGnot={tipGnot}
            setTipGnot={setTipGnot}
            tipMessage={tipMessage}
            setTipMessage={setTipMessage}
            onSendTip={handleSendTip}
            busy={busy}
          />
        )}
      </AnimatePresence>

      {/* On-Chain Transaction Progress & Confetti Celebration Modal */}
      <TxStatusModal tx={txModal} onClose={() => setTxModal(null)} />
    </div>
  );
}
