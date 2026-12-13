import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  Code2,
  Coins,
  Cookie,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  Lock,
  PenTool,
  Scale,
  Search,
  Shield,
  Users,
} from "lucide-react";
import {
  BYLINE_BOUNTIES_PATH,
  BYLINE_MARKET_PATH,
  BYLINE_PERKS_PATH,
  BYLINE_PRESS_PATH,
  BYLINE_REALM_PATH,
  GNOWEB_BASE_URL,
} from "@/lib/gno";

export type DocsSectionId =
  | "quickstart"
  | "reader"
  | "writer"
  | "market"
  | "citations"
  | "contracts"
  | "security"
  | "terms"
  | "privacy"
  | "cookies"
  | "legal";

interface DocsViewProps {
  section: DocsSectionId;
  onSelectSection: (section: DocsSectionId) => void;
  onOpenExplore: () => void;
  onOpenStudio: () => void;
}

interface NavGroup {
  title: string;
  items: Array<{
    id: DocsSectionId;
    label: string;
    icon: React.FC<{ className?: string }>;
    keywords: string;
  }>;
}

interface TocItem {
  id: string;
  label: string;
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Introduction",
    items: [
      {
        id: "quickstart",
        label: "Overview & Quickstart",
        icon: BookOpen,
        keywords: "intro start wallet adena setup architecture",
      },
      {
        id: "reader",
        label: "Reader & Collector Guide",
        icon: Users,
        keywords: "collect edition tip referral notes bookmark reading list transfer burn inspect json",
      },
      {
        id: "writer",
        label: "Writer & Curator Guide",
        icon: PenTool,
        keywords: "write markdown draft import export publish citation royalty revision issue perk bounty",
      },
    ],
  },
  {
    title: "Protocol Mechanics",
    items: [
      {
        id: "market",
        label: "Secondary Market & Royalties",
        icon: Coins,
        keywords: "secondary market list buy cancel perpetual royalty 10% grc721",
      },
      {
        id: "citations",
        label: "Citation Graph & Bounties",
        icon: GitBranch,
        keywords: "citation dag 2-hop transitive royalty graph bounties escrow research",
      },
    ],
  },
  {
    title: "Developers & Security",
    items: [
      {
        id: "contracts",
        label: "Smart Contracts & SDK",
        icon: Code2,
        keywords: "realm hub press perks market bounties avl splits mdproof svgcard grc721 sdk cli mcp gnoweb",
      },
      {
        id: "security",
        label: "Security & Permanence",
        icon: Shield,
        keywords: "custody dust sha256 audit storage permanence reclamation",
      },
    ],
  },
  {
    title: "Legal & Compliance",
    items: [
      { id: "terms", label: "Terms of Service", icon: FileText, keywords: "terms rules agreement secondary bounty" },
      { id: "privacy", label: "Privacy Policy", icon: Lock, keywords: "privacy data public blockchain wallet" },
      {
        id: "cookies",
        label: "Cookie & Storage Policy",
        icon: Cookie,
        keywords: "cookies localstorage theme drafts bookmarks",
      },
      { id: "legal", label: "Legal & Open-Source", icon: Scale, keywords: "mit license copyright open source" },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

const TOC_BY_SECTION: Record<DocsSectionId, TocItem[]> = {
  quickstart: [
    { id: "qs-overview", label: "Protocol Overview" },
    { id: "qs-requirements", label: "Requirements" },
    { id: "qs-workflow", label: "Core Workflow" },
  ],
  reader: [
    { id: "rd-reading", label: "Reading & Bookmarks" },
    { id: "rd-collect", label: "Collecting GRC721 Editions" },
    { id: "rd-tips", label: "Tips & Referral Rewards" },
    { id: "rd-manage", label: "Notes, Inspection & Burn" },
  ],
  writer: [
    { id: "wr-profile", label: "Creator Hub Profile" },
    { id: "wr-studio", label: "Markdown Studio & Drafts" },
    { id: "wr-splits", label: "Co-Authors & Citations" },
    { id: "wr-issues", label: "Revisions, Issues & Perks" },
  ],
  market: [
    { id: "mk-listing", label: "Atomic Listing" },
    { id: "mk-royalties", label: "90/10 Royalty Split" },
    { id: "mk-settlement", label: "Settlement & Cancellation" },
  ],
  citations: [
    { id: "ct-dag", label: "2-Hop Citation DAG" },
    { id: "ct-graph", label: "Interactive & SVG Graph" },
    { id: "ct-bounties", label: "Escrowed Research Bounties" },
  ],
  contracts: [
    { id: "sc-modules", label: "Gno Modules" },
    { id: "sc-sdk", label: "SDK & CLI Usage" },
    { id: "sc-mcp", label: "MCP Server Tools" },
  ],
  security: [
    { id: "sec-custody", label: "Zero-Custody & Conservation" },
    { id: "sec-provenance", label: "SHA-256 Revision Chain" },
    { id: "sec-bounties", label: "Escrow & Transfer Guards" },
    { id: "sec-state", label: "On-Chain vs. Local State" },
  ],
  terms: [
    { id: "trm-protocol", label: "1. Non-Custodial Protocol" },
    { id: "trm-ownership", label: "2. Content Ownership" },
    { id: "trm-market", label: "3. Secondary Sales & Bounties" },
    { id: "trm-warranty", label: "4. Warranty & Conduct" },
  ],
  privacy: [
    { id: "prv-collection", label: "1. Zero Data Collection" },
    { id: "prv-chain", label: "2. Public Blockchain Data" },
    { id: "prv-local", label: "3. Local-Only State" },
  ],
  cookies: [
    { id: "ck-policy", label: "Zero Tracking Cookies" },
    { id: "ck-keys", label: "Essential Storage Keys" },
  ],
  legal: [
    { id: "lg-mit", label: "MIT License" },
    { id: "lg-attribution", label: "Open-Source Attribution" },
  ],
};

function CodeBlock({ title, code }: { title?: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div className="my-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2">
        <span className="font-mono text-[11px] text-[var(--muted)]">{title || "Snippet"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] px-2 py-1 font-mono text-[11px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--fg)] transition-colors cursor-pointer"
        >
          {copied ? <Check className="h-3 w-3 text-[var(--accent)]" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--fg)]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export const DocsView: React.FC<DocsViewProps> = ({
  section,
  onSelectSection,
  onOpenExplore,
  onOpenStudio,
}) => {
  const [filter, setFilter] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [section]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredGroups = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [filter]);

  const currentIdx = ALL_ITEMS.findIndex((i) => i.id === section);
  const prevItem = currentIdx > 0 ? ALL_ITEMS[currentIdx - 1] : null;
  const nextItem = currentIdx >= 0 && currentIdx < ALL_ITEMS.length - 1 ? ALL_ITEMS[currentIdx + 1] : null;
  const tocItems = TOC_BY_SECTION[section] || [];

  const realmUrl = (pkgPath: string) =>
    `${GNOWEB_BASE_URL}/${pkgPath.replace(/^gno\.land\//, "")}`;

  const pkgBase = BYLINE_REALM_PATH.replace(/\/r\//, "/p/").replace(/\/hub$/, "");

  const contracts = [
    {
      name: "r/byline/v4/hub",
      kind: "Core Realm",
      path: BYLINE_REALM_PATH,
      role: "AVL-backed creator profiles, Markdown publishing, hash-chained revisions, strict GRC721 JSON editions with BurnEdition reclamation, 2-hop citation royalties, tips, and collector notes.",
    },
    {
      name: "r/byline/v4/press",
      kind: "Collective Realm",
      path: BYLINE_PRESS_PATH,
      role: "AVL-backed editorial publications and multi-author curated magazine issues with atomic zero-dust writer and curator revenue splits.",
    },
    {
      name: "r/byline/v4/perks",
      kind: "Perks Realm",
      path: BYLINE_PERKS_PATH,
      role: "AVL-backed collector-gated rewards verified cross-realm against hub.HasCollected and hub.IsSupporter.",
    },
    {
      name: "r/byline/v4/market",
      kind: "Market Realm",
      path: BYLINE_MARKET_PATH,
      role: "AVL-backed Secondary Edition Market with 10% perpetual creator and 2-hop Citation DAG royalties.",
    },
    {
      name: "r/byline/v4/bounties",
      kind: "Bounties Realm",
      path: BYLINE_BOUNTIES_PATH,
      role: "Escrowed on-chain research commissions with atomic 2-hop Citation Royalty payouts and anti-rugpull protection.",
    },
    {
      name: "p/byline/v4/avl",
      kind: "Pure Package",
      path: `${pkgBase}/avl`,
      role: "Zero-dependency self-balancing O(log N) AVL tree with lexicographic prefix scans and node deletion for storage-deposit reclamation.",
    },
    {
      name: "p/byline/v4/splits",
      kind: "Pure Package",
      path: `${pkgBase}/splits`,
      role: "Zero-dust integer basis-points payout engine for 2-hop transitive Citation DAG (75% Hop-1, 25% Hop-2), secondary market royalties, and multi-author issues.",
    },
    {
      name: "p/byline/v4/mdproof",
      kind: "Pure Package",
      path: `${pkgBase}/mdproof`,
      role: "Domain-separated SHA-256 article hashing, revision hash-chaining, [[cite:N]] parser, and strict URL sanitization.",
    },
    {
      name: "p/byline/v4/svgcard",
      kind: "Pure Package",
      path: `${pkgBase}/svgcard`,
      role: "Deterministic Swiss editorial SVG edition card generator, SVG protocol citation graph renderer, and strict GRC721 data:application/json;base64 TokenURI encoder.",
    },
  ];

  const mcpTools = [
    ["byline_get_stats", "Live protocol totals (creators, articles, editions, tips, notes, volume)."],
    ["byline_list_posts", "Paginated on-chain essays with prices, edition supply, citations, and hashes."],
    ["byline_get_post", "Full Markdown essay, SHA-256 revision chain, citation royalties, and collector notes."],
    ["byline_get_creator", "Creator Hub profile, verified social links, earnings, members, followers, and tips."],
    ["byline_verify_edition", "Cryptographic provenance verification for any GRC721 edition token ID."],
    ["byline_list_publications", "Editorial collectives and curated multi-author issues from r/byline/v4/press."],
    ["byline_list_perks", "Collector-gated perks from r/byline/v4/perks."],
    ["byline_list_market", "Secondary market listings, edition offers, floor offers, and sale history from r/byline/v4/market."],
    ["byline_list_bounties", "Escrowed research commissions and submissions from r/byline/v4/bounties."],
    ["byline_list_series", "Multi-part editorial series ordered by creator and chapter."],
    ["byline_get_creator_rss", "RSS 2.0 XML feed generated from any creator's on-chain articles."],
    ["byline_get_post_collectors", "On-chain collector roster for any article."],
  ];

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="mx-auto max-w-7xl pb-20">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Navigation Sidebar */}
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 space-y-5">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 focus-within:border-[var(--accent)]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter docs..."
                className="w-full bg-transparent text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/70 focus:outline-none"
              />
              <kbd className="hidden sm:inline-block rounded border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)]">
                /
              </kbd>
            </div>

            <nav aria-label="Documentation sections" className="space-y-6">
              {filteredGroups.map((group) => (
                <div key={group.title}>
                  <div className="mb-2 px-2 text-xs font-semibold text-[var(--muted)]">
                    {group.title}
                  </div>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = section === item.id;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => onSelectSection(item.id)}
                            className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                              active
                                ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent)]"
                                : "text-[var(--fg)]/80 hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]"
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
        </aside>

        {/* Center GitBook Prose Document */}
        <article className="lg:col-span-9 xl:col-span-7">
          <div className="min-w-0 border-t border-[var(--border)] pt-6 lg:border-t-0 lg:pt-0">
            {section === "quickstart" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Overview &amp; Quickstart
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Byline is a permanent, non-custodial publishing protocol on Gno.land. Creator profiles, long-form Markdown essays, GRC721 collectible editions, 2-hop citation royalties, secondary sales, and research bounties settle directly on-chain with 0% protocol fee.
                  </p>
                </header>

                <section id="qs-overview" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Protocol Overview
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Unlike Web2 publishing platforms that host content on mutable servers or charge platform take-rates, Byline stores every published article, revision hash chain, collectible edition, and editorial collective inside deterministic Gno.land AVL state. All payments execute atomically in the same call frame using integer basis-points arithmetic.
                  </p>
                </section>

                <section id="qs-requirements" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Requirements
                  </h2>
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--fg-body)]">
                    <li>
                      <strong>Reading &amp; Verification:</strong> No wallet is required. Anyone can browse Explore, inspect the Citation Graph, read essays, and verify SHA-256 hashes directly on gnoweb.
                    </li>
                    <li>
                      <strong>Publishing, Collecting &amp; Trading:</strong> Install{" "}
                      <a
                        href="https://adena.app"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent)] underline underline-offset-4"
                      >
                        Adena Wallet
                      </a>{" "}
                      to sign transactions directly from your browser.
                    </li>
                  </ul>
                </section>

                <section id="qs-workflow" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Core Workflow
                  </h2>
                  <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--fg-body)]">
                    <li>Open <strong>Explore</strong> to read published essays and inspect their on-chain SHA-256 provenance and inline Citation Graph.</li>
                    <li>Connect your wallet with <strong>Sign in</strong> in the top bar and register a permanent <code>@handle</code>.</li>
                    <li>Open <strong>Write</strong> to compose Markdown essays, attach upstream citations, and mint GRC721 editions.</li>
                    <li>Use <strong>Issues</strong>, <strong>Market</strong>, and <strong>Bounties</strong> to curate multi-author issues, trade editions, and fund research.</li>
                  </ol>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onOpenExplore}
                      className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                    >
                      Explore Essays
                    </button>
                    <button
                      type="button"
                      onClick={onOpenStudio}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      Open Write Studio
                    </button>
                  </div>

                  <figure className="mt-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/explore.png"
                      alt="Byline Explore catalog showing on-chain essays"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>
              </div>
            )}

            {section === "reader" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Reader &amp; Collector Guide
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Read distraction-free essays, collect transferable GRC721 SVG editions, support writers directly, and manage owned tokens.
                  </p>
                </header>

                <section id="rd-reading" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    1. Reading, Progress Bar &amp; Reading List
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Every article includes a reading progress indicator, an automatic Table of Contents for multi-section essays, and a <strong>Save</strong> action to bookmark essays into your personal <strong>Reading List</strong> inside Collection.
                  </p>
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/reader.png"
                      alt="Byline article reader with cover, prose, and floating action dock"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>

                <section id="rd-collect" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    2. Collecting GRC721 SVG Editions
                  </h2>
                    <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Click <strong>Collect</strong> on any essay to preview its deterministic Swiss editorial SVG card, choose a quantity (subject to any per-wallet collect limit and collect window), or optionally gift editions directly to a creator <code>@handle</code> or address. Upon confirmation, <code>hub</code> distributes 100% of the payment atomically.
                  </p>
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/collect.png"
                      alt="Collect Edition modal showing deterministic on-chain SVG edition card"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>

                <section id="rd-tips" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    3. Direct Tips &amp; 5% Referral Rewards
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Click <strong>Tip</strong> on an article or Creator Hub to send any GNOT amount with an optional message recorded permanently on the writer&apos;s Supporter Wall. Click <strong>Share (5%)</strong> to copy a personal referral link (<code>?ref=g1...</code>) that earns 5% on paid collects automatically.
                  </p>
                </section>

                <section id="rd-manage" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    4. Collector Notes, Metadata Inspection, Listing &amp; Burn
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Holding an edition or active creator Membership unlocks <strong>Collector Notes</strong> at the bottom of the essay for permanent margin commentary, quote-anchored notes (<code>PostNoteWithQuote</code>), threaded replies (<code>ReplyNote</code>), and author-pinned highlights (<code>PinNote</code>). You can also customize reader typography, toggle Focus Mode (<code>F</code>), use Command Palette (<code>Ctrl+K</code>), and navigate ordered multi-part Series chapters. Inside <strong>Collection</strong>, you can:
                  </p>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--fg-body)]">
                    <li><strong>List</strong> an edition on the Secondary Market with a single atomic batch transaction (<code>Approve</code> + <code>ListEdition</code>).</li>
                    <li><strong>Inspect JSON</strong> to view the strict GRC721 <code>TokenURIOf</code> base64 JSON metadata and SVG payload.</li>
                    <li><strong>Transfer</strong> any token directly to another Gno address via <code>TransferFrom</code>.</li>
                    <li><strong>Burn</strong> an edition via <code>BurnEdition</code> to permanently remove the token and reclaim on-chain storage.</li>
                  </ul>
                </section>
              </div>
            )}

            {section === "writer" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Writer &amp; Curator Guide
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Publish permanent Markdown essays, split revenue with co-authors and cited thinkers, push verifiable revisions, curate issues, and fulfill research bounties.
                  </p>
                </header>

                <section id="wr-profile" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    1. Creator Hub Profile
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Open your wallet menu in the top right and select <strong>Profile</strong>. Register your unique <code>@handle</code>, display name, bio, and structured social links. Existing creators update metadata via <code>UpdateProfile</code> while keeping their handle permanently locked.
                  </p>
                </section>

                <section id="wr-studio" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    2. Markdown Studio, Multi-Drafts &amp; Import/Export
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    The Write Studio provides a wide distraction-free canvas with word count, estimated reading time, live prose <strong>Preview</strong>, and per-wallet multi-draft persistence under <strong>Drafts</strong>. You can <strong>Import .md</strong> files with YAML frontmatter or <strong>Export .md</strong> backups anytime.
                  </p>
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/studio.png"
                      alt="Byline distraction-free Markdown Studio with Drafts and Import/Export"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>

                <section id="wr-splits" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    3. Co-Author Splits &amp; Citation Royalties
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Click <strong>Publish</strong> to set your edition price, supply cap (0 for open edition), per-wallet collect limit, optional timed collect window, Co-Author split (up to 50%), and upstream essays under <strong>Cite Upstream Essays</strong> (up to 20% shared upstream across 2 hops). You can also highlight any passage in an existing essay and click <strong>Cite in Essay</strong>.
                  </p>
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/publish.png"
                      alt="Publish Story modal with SVG edition preview, Co-Author split, and Citation Royalties"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>

                <section id="wr-issues" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    4. Revisions, Publications, Issues &amp; Perks
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Open <strong>My Articles</strong> to track sales, tips, citation royalties, and followers, inspect per-article <strong>Collectors</strong> rosters (with CSV export), close collecting early, or click <strong>Edit</strong> to record a new hash-chained SHA-256 revision (<code>UpdatePost</code>).
                  </p>
                  <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <img
                      src="/docs/issues.png"
                      alt="Curated Issues and Collector Perks page"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>
              </div>
            )}

            {section === "market" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Secondary Market &amp; Royalties
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Trade GRC721 article editions peer-to-peer through <code>r/byline/v4/market</code> with enforced 10% perpetual creator and upstream citation royalties.
                  </p>
                </header>

                <section id="mk-listing" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Atomic Listing
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Collectors list any owned edition directly from <strong>Collection</strong>. The UI submits a single atomic batch call combining <code>hub.Approve(marketAddr, tokenID)</code> and <code>market.ListEdition(tokenID, priceUgnot)</code>. Your edition remains in your wallet until sold.
                  </p>
                </section>

                <section id="mk-royalties" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    90/10 Perpetual Royalty Split
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Every secondary sale executes <code>splits.BuildSecondarySaleSplits</code> with zero integer dust and zero realm custody:
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Recipient</th>
                          <th className="px-4 py-2.5 font-medium">Share</th>
                          <th className="px-4 py-2.5 font-medium">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--fg)]">Seller</td>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">90%</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Transferred atomically on purchase.</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-medium text-[var(--fg)]">Creator &amp; Citation DAG</td>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">10%</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Shared across the original author and 2-hop upstream citations.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </section>

                <section id="mk-settlement" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Settlement &amp; Cancellation
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    When a buyer calls <code>BuyEdition(tokenID)</code>, the market realm verifies ownership and approval, executes <code>hub.TransferFrom</code>, routes all splits immediately via <code>banker.BankerTypeRealmSend</code>, and refunds any excess <code>ugnot</code>. Sellers can adjust prices in-place with <code>UpdateListingPrice</code> or delist anytime with <code>CancelListing</code>, and collectors can place edition-specific bids (<code>MakeOffer</code> / <code>AcceptOffer</code>) or article-wide floor bids (<code>MakePostOffer</code> / <code>AcceptPostOffer</code>), with full on-chain trade history in <code>GetSaleHistoryJSON</code>.
                  </p>
                </section>
              </div>
            )}

            {section === "citations" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Citation Graph &amp; Bounties
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Reward foundational research automatically across two upstream citation hops and commission new essays via escrowed on-chain bounties.
                  </p>
                </header>

                <section id="ct-dag" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    2-Hop Citation DAG
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Articles can only cite already-published essays with strictly lower IDs (<code>citedID &lt; currentID</code>), making circular royalty loops structurally impossible. When a cited article is collected, listed on the secondary market, or awarded a bounty, the citation pool distributes <strong>75% to Hop-1</strong> (directly cited essays) and <strong>25% to Hop-2</strong> (foundational essays cited by Hop-1).
                  </p>
                </section>

                <section id="ct-graph" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    In-Article &amp; SVG Citation Graph
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Every cited essay embeds an interactive <strong>Citation Graph</strong> directly inside the article reader so readers can inspect Hop-1 and Hop-2 upstream ancestors, downstream citations, and jump between linked essays. The full protocol topology is also rendered natively on-chain via <code>hub.Render(&quot;graph&quot;)</code>.
                  </p>
                </section>

                <section id="ct-bounties" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Escrowed Research Bounties
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Sponsors lock GNOT in <code>r/byline/v4/bounties</code> via <code>CreateBounty</code> with a title, research brief, and deadline block height. Writers submit published Byline essays via <code>SubmitArticle(bountyID, postID)</code>. When the sponsor calls <code>AwardBounty</code>, the escrow pays the winning author and automatically flows up to 20% upstream through that essay&apos;s 2-hop Citation DAG. Sponsors can only cancel when zero submissions exist or after the deadline expires.
                  </p>
                </section>
              </div>
            )}

            {section === "contracts" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Smart Contracts &amp; SDK
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Byline v4 is composed of four pure Gno packages and five live composable realms, paired with a zero-dependency TypeScript/JS SDK, CLI, and 9-tool MCP server.
                  </p>
                </header>

                <section id="sc-modules" className="space-y-3 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Gno Modules (9 Total)
                  </h2>
                  <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    {contracts.map((c) => (
                      <div key={c.name} className="p-4 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-semibold text-[var(--fg)]">{c.name}</span>
                            <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                              {c.kind}
                            </span>
                          </div>
                          <a
                            href={realmUrl(c.path)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-xs text-[var(--accent)] hover:underline"
                          >
                            View on gnoweb
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--muted)]">{c.role}</p>
                        <div className="truncate font-mono text-[11px] text-[var(--muted)]/80">{c.path}</div>
                      </div>
                    ))}
                  </div>
                </section>

                <section id="sc-sdk" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    SDK &amp; CLI Usage
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Use <code>@byline/sdk</code> for direct Tendermint2 ABCI <code>vm/qeval</code> reads with zero external dependencies, or <code>@byline/cli</code> to inspect live articles and verify edition provenance from the terminal.
                  </p>
                  <CodeBlock
                    title="@byline/sdk (Node / ESM)"
                    code={`import { BylineClient } from "./packages/sdk/index.mjs";

const client = new BylineClient();
const [stats, posts, listings, bounties] = await Promise.all([
  client.getStats(),
  client.listPosts(10),
  client.listMarketListings(),
  client.listBounties(),
]);`}
                  />
                  <CodeBlock
                    title="@byline/cli"
                    code={`node packages/cli/bin/byline.mjs stats
node packages/cli/bin/byline.mjs posts
node packages/cli/bin/byline.mjs verify 1`}
                  />
                </section>

                <section id="sc-mcp" className="space-y-3 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    MCP Server Tools (9 Tools)
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Run <code>node packages/mcp/server.mjs</code> over stdio to expose Byline v4 to AI agents and desktop assistants:
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Tool</th>
                          <th className="px-4 py-2.5 font-medium">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {mcpTools.map(([tool, desc]) => (
                          <tr key={tool}>
                            <td className="px-4 py-2.5 font-mono text-[var(--fg)]">{tool}</td>
                            <td className="px-4 py-2.5 text-[var(--muted)]">{desc}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}

            {section === "security" && (
              <div className="space-y-8">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Security &amp; Permanence Model
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    How Byline protects creator funds, verifies editorial integrity, and separates on-chain permanence from local browser state.
                  </p>
                </header>

                <section id="sec-custody" className="space-y-2 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Zero-Custody &amp; Exact Conservation
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Neither <code>hub</code>, <code>press</code>, nor <code>market</code> retains user funds across transactions. All primary collects, tips, co-author shares, 2-hop citation royalties, secondary sales, and issue payouts settle atomically inside the same call frame using integer basis-points math with zero <code>ugnot</code> dust lost. Excess coins are refunded immediately.
                  </p>
                </section>

                <section id="sec-provenance" className="space-y-2 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Hash-Chained SHA-256 Revisions
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Every published essay computes a domain-separated SHA-256 content hash and links to a deterministic revision chain hash. Editing an article increments its version while preserving verifiable provenance for every prior edition holder.
                  </p>
                </section>

                <section id="sec-bounties" className="space-y-2 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Escrow, Approval &amp; Call Guards
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    Coin-moving entrypoints enforce <code>cur.Previous().IsUserCall()</code> to block intermediate realm spoofing. <code>TransferFrom</code> clears stale token approvals before reassigning ownership, and <code>r/byline/v4/bounties</code> blocks sponsor cancellation whenever submissions exist prior to deadline expiration.
                  </p>
                </section>

                <section id="sec-state" className="space-y-2 border-t border-[var(--border)] pt-6 scroll-mt-24">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    On-Chain vs. Local Browser State
                  </h2>
                  <p className="text-sm leading-relaxed text-[var(--fg-body)]">
                    All profiles, published articles, revisions, GRC721 editions, market listings, bounties, tips, collector notes, publications, issues, and perks are stored 100% on-chain in O(log N) AVL trees. Only private unpublished drafts, personal Reading List bookmarks, theme preference, and wallet session state remain in local browser storage.
                  </p>
                </section>
              </div>
            )}

            {section === "terms" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Terms of Service
                  </h1>
                  <p className="mt-2 font-mono text-xs text-[var(--muted)]">
                    Last updated: December 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p>
                    By accessing or using the Byline web interface or interacting with the Byline smart contracts on Gno.land, you agree to these Terms of Service.
                  </p>
                  <h2 id="trm-protocol" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    1. Non-Custodial Protocol
                  </h2>
                  <p>
                    Byline is an open-source, non-custodial interface to public smart contracts on Gno.land. You retain full custody and control over your wallet keys, published essays, and tokens at all times. Signed transactions are irreversible once confirmed on-chain.
                  </p>
                  <h2 id="trm-ownership" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    2. Content Ownership &amp; Responsibility
                  </h2>
                  <p>
                    You retain full copyright and ownership of the essays, metadata, and links you publish. Because blockchain state is public and permanent, you are solely responsible for ensuring that you have the legal right to publish your content.
                  </p>
                  <h2 id="trm-market" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    3. Secondary Sales &amp; Escrowed Bounties
                  </h2>
                  <p>
                    Secondary edition listings and escrowed research bounties execute deterministically through public Gno realms. Bounty sponsors and participating authors are solely responsible for submission quality and award decisions.
                  </p>
                  <h2 id="trm-warranty" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    4. No Warranty &amp; Prohibited Conduct
                  </h2>
                  <p>
                    Collectible editions, tips, and curated issues are digital publishing primitives, not investment contracts or financial products. The software and smart contracts are provided &quot;as is&quot; without warranty of any kind. You agree not to publish malicious scripts, phishing links, or unlawful content.
                  </p>
                </div>
              </div>
            )}

            {section === "privacy" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Privacy Policy
                  </h1>
                  <p className="mt-2 font-mono text-xs text-[var(--muted)]">
                    Last updated: December 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p>
                    Byline is designed with privacy-by-architecture: we do not require accounts, email addresses, passwords, or centralized user databases.
                  </p>
                  <h2 id="prv-collection" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    1. Zero Personal Data Collection
                  </h2>
                  <p>
                    Byline does not collect, sell, or share personal identifying information, analytics profiles, or advertising trackers.
                  </p>
                  <h2 id="prv-chain" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    2. Public Blockchain Data
                  </h2>
                  <p>
                    Any information you explicitly publish via a signed transaction (such as your Gno wallet address, chosen <code>@handle</code>, bio, social links, essays, collector notes, tips, market listings, and bounty submissions) is written to the public Gno.land blockchain and is permanently visible to anyone.
                  </p>
                  <h2 id="prv-local" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    3. Local-Only Private Data
                  </h2>
                  <p>
                    Unpublished Markdown drafts and your Reading List bookmarks remain strictly inside your local browser storage and are never transmitted to any server until you explicitly click Publish.
                  </p>
                </div>
              </div>
            )}

            {section === "cookies" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Cookie &amp; Local Storage Policy
                  </h1>
                  <p className="mt-2 font-mono text-xs text-[var(--muted)]">
                    Last updated: December 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p id="ck-policy" className="scroll-mt-24">
                    Byline uses <strong>zero third-party advertising or tracking cookies</strong>. Only essential browser <code>localStorage</code> keys required for core application state are stored locally:
                  </p>
                  <div id="ck-keys" className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] scroll-mt-24">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--border)] text-[var(--muted)]">
                        <tr>
                          <th className="px-4 py-2.5 font-medium">Storage Key</th>
                          <th className="px-4 py-2.5 font-medium">Purpose</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        <tr>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">byline-theme</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Remembers your Light or Archival Dark mode preference.</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">byline-wallet-*</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Keeps your Adena Wallet session connected across page refreshes.</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">byline-drafts-v1:*</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Auto-saves your private unpublished Markdown drafts per wallet.</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">byline-bookmarks-v1:*</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Stores essays saved to your personal Reading List.</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-2.5 font-mono text-[var(--fg)]">byline-chain-cache-v1</td>
                          <td className="px-4 py-2.5 text-[var(--muted)]">Caches the latest verified on-chain snapshot for instant page reloads before live RPC refresh.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                  <p>
                    You can clear all stored items anytime through your browser settings or by logging out of your wallet.
                  </p>
                </div>
              </div>
            )}

            {section === "legal" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Legal &amp; Open-Source License
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Byline is open-source software released under the MIT License.
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <div id="lg-mit" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 font-mono text-xs leading-relaxed text-[var(--muted)] scroll-mt-24">
                    MIT License: Copyright (c) 2026 Byline Contributors. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the standard MIT notice.
                  </div>
                  <h2 id="lg-attribution" className="font-display text-lg font-semibold text-[var(--fg)] scroll-mt-24">
                    Third-Party Open-Source Attribution
                  </h2>
                  <p>
                    Byline builds upon open-source projects including Gno.land, React, Vite, Tailwind CSS, Framer Motion, Lucide React, <code>@uiw/react-md-editor</code>, and <code>@gnolang/gno-js-client</code>. All third-party trademarks belong to their respective owners.
                  </p>
                  <p>
                    Source code repository:{" "}
                    <a
                      href="https://github.com/shoaround/Byline"
                      target="_blank"
                      rel="noreferrer"
                      className="text-[var(--accent)] underline underline-offset-4"
                    >
                      github.com/shoaround/Byline
                    </a>
                  </p>
                </div>
              </div>
            )}

            {/* GitBook Previous / Next Pagination */}
            <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-6">
              {prevItem ? (
                <button
                  type="button"
                  onClick={() => onSelectSection(prevItem.id)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent)] cursor-pointer"
                >
                  <div className="text-[11px] text-[var(--muted)]">Previous</div>
                  <div className="mt-0.5 font-semibold text-[var(--fg)]">{prevItem.label}</div>
                </button>
              ) : (
                <div />
              )}
              {nextItem && (
                <button
                  type="button"
                  onClick={() => onSelectSection(nextItem.id)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-right text-xs transition-colors hover:border-[var(--accent)] cursor-pointer"
                >
                  <div className="text-[11px] text-[var(--muted)]">Next</div>
                  <div className="mt-0.5 font-semibold text-[var(--fg)]">{nextItem.label}</div>
                </button>
              )}
            </div>
          </div>
        </article>

        {/* Right Sticky "On this page" TOC */}
        <aside className="hidden xl:block xl:col-span-2">
          <div className="sticky top-24 space-y-2 border-l border-[var(--border)] pl-4">
            <div className="text-xs font-semibold text-[var(--fg)]">On this page</div>
            <ul className="space-y-1.5">
              {tocItems.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => scrollToHeading(item.id)}
                    className="block text-left text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
