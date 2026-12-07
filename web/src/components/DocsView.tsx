import React, { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  Code2,
  Cookie,
  ExternalLink,
  FileCheck2,
  FileText,
  Lock,
  PenTool,
  Scale,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { BYLINE_PERKS_PATH, BYLINE_PRESS_PATH, BYLINE_REALM_PATH, GNOWEB_BASE_URL } from "@/lib/gno";

export type DocsSectionId =
  | "quickstart"
  | "reader"
  | "writer"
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

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Getting Started",
    items: [
      { id: "quickstart", label: "Overview & Quickstart", icon: BookOpen, keywords: "intro start wallet adena setup" },
      { id: "reader", label: "Reader & Collector Guide", icon: Users, keywords: "collect edition tip referral notes bookmark reading list transfer" },
      { id: "writer", label: "Writer & Curator Guide", icon: PenTool, keywords: "write markdown draft import export publish citation royalty revision issue perk" },
    ],
  },
  {
    title: "Protocol & Security",
    items: [
      { id: "contracts", label: "Smart Contracts & SDK", icon: Code2, keywords: "realm hub press perks splits mdproof svgcard grc721 sdk cli mcp gnoweb" },
      { id: "security", label: "Security & Permanence", icon: Shield, keywords: "custody dust sha256 audit storage permanence" },
    ],
  },
  {
    title: "Legal & Compliance",
    items: [
      { id: "terms", label: "Terms of Service", icon: FileText, keywords: "tnc terms rules user agreement" },
      { id: "privacy", label: "Privacy Policy", icon: Lock, keywords: "privacy data public blockchain wallet" },
      { id: "cookies", label: "Cookie & Storage Policy", icon: Cookie, keywords: "cookies localstorage theme drafts bookmarks" },
      { id: "legal", label: "Legal & Open-Source", icon: Scale, keywords: "mit license copyright open source attribution" },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export const DocsView: React.FC<DocsViewProps> = ({
  section,
  onSelectSection,
  onOpenExplore,
  onOpenStudio,
}) => {
  const [filter, setFilter] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [section]);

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

  const realmUrl = (pkgPath: string) =>
    `${GNOWEB_BASE_URL}/${pkgPath.replace(/^gno\.land\//, "")}`;

  const pkgBase = BYLINE_REALM_PATH.replace(/\/r\//, "/p/").replace(/\/hub$/, "");

  const contracts = [
    {
      name: "r/byline/v3/hub",
      kind: "Core Realm",
      path: BYLINE_REALM_PATH,
      role: "Creator profiles, Markdown publishing, hash-chained revisions, GRC721 SVG editions, citation royalties, tips, and edition-gated collector notes.",
    },
    {
      name: "r/byline/v3/press",
      kind: "Collective Realm",
      path: BYLINE_PRESS_PATH,
      role: "Editorial publications and multi-author curated magazine issues with atomic zero-dust writer and curator revenue splits.",
    },
    {
      name: "r/byline/v3/perks",
      kind: "Perks Realm",
      path: BYLINE_PERKS_PATH,
      role: "Collector-gated rewards verified cross-realm against hub.HasCollected and hub.IsSupporter.",
    },
    {
      name: "p/byline/v3/splits",
      kind: "Pure Package",
      path: `${pkgBase}/splits`,
      role: "Zero-dust integer basis-points payout math guaranteeing sum(payouts) == total paid with zero remainder loss.",
    },
    {
      name: "p/byline/v3/mdproof",
      kind: "Pure Package",
      path: `${pkgBase}/mdproof`,
      role: "Domain-separated SHA-256 article hashing, revision hash-chaining, [[cite:N]] parsing, and strict URL sanitization.",
    },
    {
      name: "p/byline/v3/svgcard",
      kind: "Pure Package",
      path: `${pkgBase}/svgcard`,
      role: "Deterministic Swiss editorial SVG edition card generator, GRC721 base64 TokenURI, and SVG citation graph.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl pb-20">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* GitBook-Style Left Sidebar */}
        <aside className="lg:col-span-3">
          <div className="lg:sticky lg:top-24 space-y-5">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 focus-within:border-[var(--accent)]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter docs..."
                className="w-full bg-transparent text-xs text-[var(--fg)] placeholder:text-[var(--muted)]/70 focus:outline-none"
              />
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

        {/* Main Documentation Content */}
        <article className="lg:col-span-9">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10">
            {section === "quickstart" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Overview &amp; Quickstart
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Byline is a permanent, on-chain publishing platform built on Gno.land. Every creator profile, Markdown essay, GRC721 SVG collectible edition, tip, and curated magazine issue settles directly on-chain with zero centralized custody and 0% platform fee.
                  </p>
                </header>

                <section className="space-y-3">
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                    What You Need
                  </h2>
                  <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-[var(--fg-body)]">
                    <li>
                      <strong>Reading &amp; Verifying:</strong> No wallet is required. Anyone can browse Explore, search by topic or creator, read full essays, and verify SHA-256 hashes on gnoweb.
                    </li>
                    <li>
                      <strong>Collecting, Tipping &amp; Publishing:</strong> Install{" "}
                      <a
                        href="https://adena.app"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--accent)] underline underline-offset-4"
                      >
                        Adena Wallet
                      </a>{" "}
                      and connect your Gno account to sign on-chain transactions directly from your browser.
                    </li>
                  </ul>
                </section>

                <section className="space-y-3 border-t border-[var(--border)] pt-6">
                  <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                    Start in 60 Seconds
                  </h2>
                  <ol className="list-decimal space-y-2.5 pl-5 text-sm leading-relaxed text-[var(--fg-body)]">
                    <li>Open <strong>Explore</strong> to read live essays and inspect on-chain provenance.</li>
                    <li>Click <strong>Sign in</strong> in the top bar and approve the connection in Adena Wallet.</li>
                    <li>Click <strong>Write</strong> to draft an essay in Markdown, preview your typography, and mint a collectible edition.</li>
                    <li>Open <strong>Issues</strong> to launch a publication, curate multi-author magazine issues, or publish collector perks.</li>
                  </ol>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onOpenExplore}
                      className="rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:opacity-95 cursor-pointer"
                    >
                      Explore Live Essays
                    </button>
                    <button
                      type="button"
                      onClick={onOpenStudio}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                    >
                      Open Write Studio
                    </button>
                  </div>

                  <figure className="mt-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                    <img
                      src="/docs/explore.png"
                      alt="Byline Explore catalog showing live on-chain essays"
                      loading="lazy"
                      className="w-full h-auto block"
                    />
                  </figure>
                </section>
              </div>
            )}

            {section === "reader" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Reader &amp; Collector Guide
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Read distraction-free essays, collect permanent GRC721 SVG editions, support writers directly, and unlock collector-only perks.
                  </p>
                </header>

                <div className="space-y-5 text-sm leading-relaxed text-[var(--fg-body)]">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">1. Reading, Progress Bar &amp; Reading List</h2>
                    <p className="mt-1.5">
                      Every article page includes a top reading progress indicator, an automatic Table of Contents for multi-section essays, and a <strong>Save</strong> button to bookmark essays into your personal <strong>Reading List</strong> inside Collection.
                    </p>
                    <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                      <img
                        src="/docs/reader.png"
                        alt="Byline article reader with cover, prose, and floating action dock"
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </figure>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">2. Collecting GRC721 SVG Editions</h2>
                    <p className="mt-1.5">
                      Click <strong>Collect</strong> on any essay to preview its deterministic Swiss editorial SVG card before signing. Once confirmed, Byline mints a transferable GRC721 token straight to your wallet and streams 100% of the payment atomically to the author, any co-author, cited upstream authors, and referrer.
                    </p>
                    <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                      <img
                        src="/docs/collect.png"
                        alt="Collect Edition modal showing deterministic on-chain SVG edition card"
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </figure>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">3. Direct Tips &amp; 5% Referral Rewards</h2>
                    <p className="mt-1.5">
                      Click <strong>Tip</strong> on an article or Creator Hub to send any GNOT amount (including decimals such as 0.1 GNOT) with a note posted permanently on the writer&apos;s Supporter Wall. Click <strong>Share (5%)</strong> to copy a personal referral link (`?ref=g1...`) that earns 5% on paid collects automatically.
                    </p>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">4. Collector Notes &amp; Token Transfers</h2>
                    <p className="mt-1.5">
                      Holding an edition unlocks <strong>Collector Notes</strong> at the bottom of the essay so you can leave permanent margin commentary. Visit <strong>Collection</strong> anytime to view your SVG editions or transfer any token to another Gno address via <code>TransferFrom</code>.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {section === "writer" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Writer &amp; Curator Guide
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Publish permanent Markdown essays, split revenue automatically with co-authors and cited thinkers, push verifiable revisions, and curate multi-author magazine issues.
                  </p>
                </header>

                <div className="space-y-5 text-sm leading-relaxed text-[var(--fg-body)]">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">1. Creator Hub Profile</h2>
                    <p className="mt-1.5">
                      Open your wallet dropdown in the top right and select <strong>Profile</strong>. Register your unique <code>@handle</code>, display name, bio, and structured social links (Website, X, GitHub, Discord, LinkedIn, YouTube, Telegram, and more). Existing creators update their profile via <code>UpdateProfile</code> while keeping their handle permanently locked.
                    </p>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">2. Markdown Studio, Multi-Drafts &amp; Import/Export</h2>
                    <p className="mt-1.5">
                      The Write Studio gives you a wide distraction-free canvas with live word count, estimated reading time, live prose <strong>Preview</strong>, and automatic per-wallet multi-draft saving under the <strong>Drafts</strong> menu. You can also <strong>Import .md</strong> files with YAML frontmatter or <strong>Export .md</strong> backups anytime.
                    </p>
                    <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                      <img
                        src="/docs/studio.png"
                        alt="Byline distraction-free Markdown Studio with Drafts and Import/Export"
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </figure>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">3. Co-Author Splits &amp; Citation Royalties</h2>
                    <p className="mt-1.5">
                      Click <strong>Publish</strong> to set your edition price, supply cap (0 for open edition), optional Co-Author address and split (up to 50%), and select upstream essays under <strong>Cite Upstream Essays</strong> (up to 20% shared upstream). Every paid collect atomically distributes funds using zero-dust integer math.
                    </p>
                    <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                      <img
                        src="/docs/publish.png"
                        alt="Publish Story modal with SVG edition preview, Co-Author split, and Citation Royalties"
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </figure>
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[var(--fg)]">4. Revisions, Publications, Issues &amp; Perks</h2>
                    <p className="mt-1.5">
                      Open <strong>My Articles</strong> from the wallet menu to view earnings and click <strong>Edit</strong> to record a new hash-chained SHA-256 revision (<code>UpdatePost</code>). On the <strong>Issues</strong> page, click <strong>+ New Publication</strong>, <strong>+ Publish Issue</strong> to bundle multiple live essays with automatic revenue splits, and <strong>+ Create Perk</strong> to reward verified collectors cross-realm.
                    </p>
                    <figure className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                      <img
                        src="/docs/issues.png"
                        alt="Curated Issues and Collector Perks page"
                        loading="lazy"
                        className="w-full h-auto block"
                      />
                    </figure>
                  </div>
                </div>
              </div>
            )}

            {section === "contracts" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Smart Contracts &amp; SDK
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    Byline is composed of three pure Gno packages and three live composable realms, plus zero-dependency SDK, CLI, and MCP tooling.
                  </p>
                </header>

                <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]">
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

                <section className="space-y-3 border-t border-[var(--border)] pt-6">
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
                    Developer Ecosystem Packages
                  </h2>
                  <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--fg-body)]">
                    <li><code>packages/sdk</code> (<code>@byline/sdk</code>): Zero-dependency typed client for querying hubs, essays, editions, and verification proofs.</li>
                    <li><code>packages/cli</code> (<code>@byline/cli</code>): Command-line utility for inspecting live stats, posts, and verifying SHA-256 content proofs.</li>
                    <li><code>packages/mcp</code> (<code>@byline/mcp</code>): 7-tool Model Context Protocol server enabling AI agents to read and verify on-chain essays.</li>
                  </ul>
                </section>
              </div>
            )}

            {section === "security" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Security &amp; Permanence Model
                  </h1>
                  <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                    How Byline protects creator funds, verifies editorial integrity, and separates on-chain permanence from local browser conveniences.
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                    <div className="flex items-center gap-2 font-semibold text-[var(--fg)]">
                      <FileCheck2 className="h-4 w-4 text-[var(--accent)]" />
                      Zero-Custody &amp; Exact Conservation
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--muted)]">
                      Neither the hub realm nor the press realm holds user funds across transactions. All paid collects, tips, co-author shares, citation royalties, and issue payouts are settled atomically inside the same call frame using integer basis-points math with zero ugnot dust lost. Excess funds are refunded immediately.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                    <div className="font-semibold text-[var(--fg)]">Hash-Chained SHA-256 Revisions</div>
                    <p className="mt-1.5 text-xs text-[var(--muted)]">
                      Every published essay computes a domain-separated SHA-256 content hash and appends to a deterministic revision chain hash. Editing an article increments its version while preserving verifiable provenance for every prior edition holder.
                    </p>
                  </div>

                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4">
                    <div className="font-semibold text-[var(--fg)]">On-Chain vs. Local Browser State</div>
                    <p className="mt-1.5 text-xs text-[var(--muted)]">
                      All profiles, published articles, revisions, GRC721 editions, transfers, tips, collector notes, publications, issues, and perks are stored 100% on-chain. Only private unpublished drafts, personal reading list bookmarks, theme preference, and wallet session persistence are kept locally in your browser.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {section === "terms" && (
              <div className="space-y-6">
                <header className="border-b border-[var(--border)] pb-6">
                  <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
                    Terms of Service
                  </h1>
                  <p className="mt-2 font-mono text-xs text-[var(--muted)]">
                    Last updated: December 7, 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p>
                    By accessing or using the Byline web interface or interacting with the Byline smart contracts on Gno.land, you agree to these Terms of Service.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">1. Non-Custodial Protocol</h2>
                  <p>
                    Byline is an open-source, non-custodial interface to public smart contracts on Gno.land. You retain full custody and control over your wallet keys, published essays, and tokens at all times. Transactions signed through your wallet are irreversible once confirmed on-chain.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">2. Content Ownership &amp; Responsibility</h2>
                  <p>
                    You retain full copyright and ownership of the essays, metadata, and links you publish. Because blockchain state is public and permanent, you are solely responsible for ensuring that you have the legal right to publish your content and that it does not infringe third-party intellectual property or violate applicable laws.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">3. No Financial Advice or Warranty</h2>
                  <p>
                    Collectible editions, tips, and curated issues are digital publishing primitives, not investment contracts or financial products. The software and smart contracts are provided &quot;as is&quot; without warranty of any kind.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">4. Prohibited Conduct</h2>
                  <p>
                    You agree not to publish malicious scripts, phishing links, unlawful content, or attempt to exploit smart contract interfaces or impersonate other creators.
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
                    Last updated: December 7, 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p>
                    Byline is designed with privacy-by-architecture: we do not require accounts, email addresses, passwords, or centralized user databases.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">1. Zero Personal Data Collection</h2>
                  <p>
                    Byline does not collect, sell, or share personal identifying information, analytics profiles, or advertising trackers.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">2. Public Blockchain Data</h2>
                  <p>
                    Any information you explicitly publish via a signed transaction (such as your Gno wallet address, chosen <code>@handle</code>, bio, social links, essays, collector notes, tips, and edition ownership) is written to the public Gno.land blockchain and is permanently visible to anyone. Do not publish private personal data on-chain.
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">3. Local-Only Private Data</h2>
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
                    Last updated: December 7, 2026
                  </p>
                </header>

                <div className="space-y-4 text-sm leading-relaxed text-[var(--fg-body)]">
                  <p>
                    Byline uses <strong>zero third-party advertising or tracking cookies</strong>. We only use essential browser <code>localStorage</code> keys strictly required for core app functionality:
                  </p>
                  <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)]">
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
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 font-mono text-xs leading-relaxed text-[var(--muted)]">
                    MIT License: Copyright (c) 2026 Byline Contributors. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the standard MIT notice.
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[var(--fg)]">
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

            {/* GitBook-Style Previous / Next Page Footer */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-6">
              {prevItem ? (
                <button
                  type="button"
                  onClick={() => onSelectSection(prevItem.id)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-left text-xs transition-colors hover:border-[var(--accent)] cursor-pointer"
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
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-right text-xs transition-colors hover:border-[var(--accent)] cursor-pointer"
                >
                  <div className="text-[11px] text-[var(--muted)]">Next</div>
                  <div className="mt-0.5 font-semibold text-[var(--fg)]">{nextItem.label}</div>
                </button>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
};
