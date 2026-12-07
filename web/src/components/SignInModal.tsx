import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";

interface SignInModalProps {
  open: boolean;
  reason?: string;
  onClose: () => void;
  onSignIn: () => Promise<void>;
}

type PovTab = "reader" | "writer";

const SLIDE_MS = 4500;

export const SignInModal: React.FC<SignInModalProps> = ({
  open,
  reason,
  onClose,
  onSignIn,
}) => {
  const [pov, setPov] = useState<PovTab>("reader");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!open || paused) return;
    const timer = window.setInterval(() => {
      setPov((prev) => (prev === "reader" ? "writer" : "reader"));
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [open, paused]);

  const isReader = pov === "reader";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="signin-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            key="signin-card"
            role="dialog"
            aria-modal="true"
            aria-label={reason || "Sign in to Byline"}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative grid w-full max-w-[780px] overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] md:grid-cols-12"
            style={{ boxShadow: "0 32px 80px rgba(0,0,0,0.48)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-4 top-4 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--muted)] backdrop-blur-sm hover:text-[var(--fg)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Left Animated Visual Slide Stage */}
            <div className="relative flex min-h-[290px] flex-col justify-between overflow-hidden bg-[#151411] p-7 text-[#F6F4EE] md:col-span-6">
              {/* Dynamic ambient glow shifting color by POV */}
              <motion.div
                aria-hidden="true"
                animate={{
                  background: isReader
                    ? "radial-gradient(circle, #C84B31 0%, transparent 70%)"
                    : "radial-gradient(circle, #2D6A4F 0%, transparent 70%)",
                }}
                transition={{ duration: 0.5 }}
                className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full opacity-40 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -right-14 h-56 w-56 rounded-full opacity-25 blur-3xl"
                style={{
                  background: "radial-gradient(circle, #E6B86A 0%, transparent 70%)",
                }}
              />

              {/* Brand Mark */}
              <div className="relative z-10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <svg width="20" height="20" viewBox="0 0 256 256" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      fill="#F6F4EE"
                      d="M 60 32 L 104 54 L 104 92.4 A 68 68 0 1 1 60 156 Z M 128 128 A 28 28 0 1 0 128 184 A 28 28 0 1 0 128 128 Z"
                    />
                  </svg>
                  <span className="font-display text-lg font-semibold tracking-tight">
                    Byline
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#9E998E]">
                  {isReader ? "01 / 02" : "02 / 02"}
                </span>
              </div>

              {/* Animated Visual Scene per POV */}
              <div className="relative z-10 my-6 flex h-[176px] items-center justify-center">
                <AnimatePresence mode="wait">
                  {isReader ? (
                    <motion.div
                      key="visual-reader"
                      initial={{ opacity: 0, x: -24, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: 24, scale: 0.96 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="relative w-full max-w-[270px]"
                    >
                      {/* Back Perk Pass Card */}
                      <motion.div
                        initial={{ rotate: 4, y: 8 }}
                        animate={{ rotate: 5, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="absolute -right-2 -top-4 h-28 w-44 rounded-2xl border border-white/15 bg-[#23211C] p-3.5 shadow-xl"
                      >
                        <div className="font-mono text-[9px] text-[#E6B86A]">
                          HOLDER PERK
                        </div>
                        <div className="mt-1 font-display text-sm font-semibold text-[#F6F4EE]">
                          Private Notes &amp; Drops
                        </div>
                      </motion.div>

                      {/* Main Collectible Print Card */}
                      <motion.div
                        initial={{ rotate: -3, y: 12 }}
                        animate={{ rotate: -2, y: 0 }}
                        whileHover={{ rotate: 0, y: -3 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="relative z-10 mt-5 rounded-2xl border border-white/20 bg-[#F8F6F1] p-4 text-[#171614] shadow-2xl"
                      >
                        <div className="flex items-center justify-between border-b border-[#DAD5C8] pb-2">
                          <span className="font-mono text-[10px] font-semibold text-[#C84B31]">
                            @you
                          </span>
                          <span className="rounded bg-[#171614] px-2 py-0.5 font-mono text-[9px] font-semibold text-[#F8F6F1]">
                            NO. 001 / 050
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-12 items-center gap-2.5">
                          <div className="col-span-8 font-display text-base font-bold leading-tight">
                            Permanent Essays
                          </div>
                          <div className="relative col-span-4 aspect-[4/3] overflow-hidden rounded-md bg-[#171614]">
                            <div className="absolute -right-2 -top-2 h-8 w-8 rounded-full bg-[#C84B31]" />
                            <div className="absolute bottom-1.5 left-1.5 right-1.5 h-1 rounded bg-[#F8F6F1]/80" />
                          </div>
                        </div>
                      </motion.div>

                      {/* Floating 5% Share Reward Tag */}
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ delay: 0.14, duration: 0.28 }}
                        className="absolute -bottom-3 -right-2 z-20 rounded-xl border border-[#C84B31]/40 bg-[#C84B31] px-3 py-1.5 font-mono text-[11px] font-bold text-white shadow-lg"
                      >
                        +5% Share Reward
                      </motion.div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="visual-writer"
                      initial={{ opacity: 0, x: 24, scale: 0.96 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -24, scale: 0.96 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      className="relative w-full max-w-[275px] space-y-2.5"
                    >
                      {/* Writer Hub Payout Card */}
                      <div className="rounded-2xl border border-white/15 bg-[#1E1C18] p-4 shadow-2xl">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-[#F6F4EE]">
                            @yourhandle
                          </span>
                          <span className="font-mono text-xs font-bold text-[#6EE7B7]">
                            0% Fee
                          </span>
                        </div>

                        {/* Animated Direct Split Bars */}
                        <div className="mt-3.5 space-y-2">
                          <div>
                            <div className="flex justify-between font-mono text-[10px] text-[#B5B0A6]">
                              <span>Edition Sales &amp; Tips</span>
                              <span className="text-[#F6F4EE]">100%</span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                                className="h-full rounded-full bg-[#C84B31]"
                              />
                            </div>
                          </div>

                          <div>
                            <div className="flex justify-between font-mono text-[10px] text-[#B5B0A6]">
                              <span>Citation Royalties</span>
                              <span className="text-[#E6B86A]">+15% upstream</span>
                            </div>
                            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: "68%" }}
                                transition={{
                                  duration: 0.55,
                                  delay: 0.1,
                                  ease: [0.22, 1, 0.36, 1],
                                }}
                                className="h-full rounded-full bg-[#E6B86A]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Incoming Tip Pill */}
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.16, duration: 0.28 }}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-[#25231E] px-3.5 py-2 font-mono text-[11px]"
                      >
                        <span className="text-[#B5B0A6]">Direct tip received</span>
                        <span className="font-bold text-[#6EE7B7]">+1.5 GNOT</span>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Slide Progress Indicators */}
              <div className="relative z-10 grid grid-cols-2 gap-2">
                {(["reader", "writer"] as PovTab[]).map((tab) => {
                  const active = pov === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPov(tab)}
                      className="group py-1 text-left cursor-pointer"
                    >
                      <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
                        {active ? (
                          <motion.div
                            key={`${tab}-${paused ? "p" : "r"}`}
                            initial={{ width: "0%" }}
                            animate={{ width: paused ? "50%" : "100%" }}
                            transition={{
                              duration: paused ? 0.2 : SLIDE_MS / 1000,
                              ease: "linear",
                            }}
                            className="h-full rounded-full bg-[#F6F4EE]"
                          />
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Interactive POV Switcher & CTA */}
            <div className="flex flex-col justify-between p-7 sm:p-8 md:col-span-6">
              <div>
                {/* Segmented POV Tabs */}
                <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(
                    [
                      { id: "reader", label: "For Readers" },
                      { id: "writer", label: "For Writers" },
                    ] as const
                  ).map((t) => {
                    const active = pov === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setPov(t.id)}
                        className={`relative rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? "text-[var(--bg)]"
                            : "text-[var(--muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="signin-pov-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[var(--fg)]"
                          />
                        )}
                        <span className="relative z-10">{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Animated Headline + Ultra-Crisp Stats */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={pov}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-6"
                  >
                    <h2 className="font-display text-3xl font-semibold leading-[1.12] tracking-tight text-[var(--fg)]">
                      {isReader ? (
                        <>
                          Own what you read.
                          <br />
                          <span className="text-[var(--accent)]">Earn when you share.</span>
                        </>
                      ) : (
                        <>
                          Publish permanently.
                          <br />
                          <span className="text-[var(--accent)]">Keep 100% you earn.</span>
                        </>
                      )}
                    </h2>

                    <div className="mt-6 grid grid-cols-3 gap-2.5">
                      {(isReader
                        ? [
                            { stat: "Own", label: "Editions" },
                            { stat: "5%", label: "Share cut" },
                            { stat: "Perks", label: "Unlocked" },
                          ]
                        : [
                            { stat: "0%", label: "Fees" },
                            { stat: "100%", label: "Direct tips" },
                            { stat: "Cited", label: "Royalties" },
                          ]
                      ).map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
                        >
                          <div className="font-display text-lg font-bold text-[var(--fg)]">
                            {item.stat}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                            {item.label}
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  type="button"
                  onClick={onSignIn}
                  className="group flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3.5 text-sm font-semibold text-[var(--accent-fg)] shadow-lg shadow-[var(--accent)]/20 hover:opacity-95 cursor-pointer"
                >
                  <span>Sign in</span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                </button>

                <div className="flex items-center justify-center gap-4 text-xs text-[var(--muted)]">
                  <a
                    href="https://adena.app"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--fg)] underline underline-offset-4 transition-colors"
                  >
                    Get Adena
                  </a>
                  <span>·</span>
                  <a
                    href="https://faucet.gno.land"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[var(--fg)] underline underline-offset-4 transition-colors"
                  >
                    Faucet
                  </a>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
