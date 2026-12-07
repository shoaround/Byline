import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  PartyPopper,
  Sparkles,
  X,
} from "lucide-react";

export type TxPhase = "signing" | "broadcasting" | "syncing" | "success" | "error";

export interface TxModalState {
  phase: TxPhase;
  actionTitle: string;
  actionSubtitle: string;
  successHeadline: string;
  successMessage: string;
  txHash?: string;
  errorMessage?: string;
  primaryCtaLabel?: string;
  onPrimaryCta?: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  alpha: number;
  shape: "rect" | "ribbon" | "circle";
}

const CONFETTI_COLORS = [
  "#E26348",
  "#F5B73B",
  "#34D399",
  "#FB7185",
  "#38BDF8",
  "#A78BFA",
  "#FBBF24",
  "#FAF8F5",
];

function ConfettiCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const pieces: ConfettiPiece[] = [];
    const spawnBurst = (
      originX: number,
      originY: number,
      count: number,
      angleMinDeg: number,
      angleMaxDeg: number,
      speedMin: number,
      speedMax: number
    ) => {
      for (let i = 0; i < count; i++) {
        const angle =
          ((angleMinDeg + Math.random() * (angleMaxDeg - angleMinDeg)) * Math.PI) / 180;
        const speed = speedMin + Math.random() * (speedMax - speedMin);
        const shapeRoll = Math.random();
        const shape: ConfettiPiece["shape"] =
          shapeRoll < 0.6 ? "rect" : shapeRoll < 0.85 ? "ribbon" : "circle";
        pieces.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: shape === "ribbon" ? 4 + Math.random() * 4 : 7 + Math.random() * 6,
          h: shape === "ribbon" ? 14 + Math.random() * 10 : 5 + Math.random() * 6,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.24,
          tilt: Math.random() * Math.PI * 2,
          vTilt: 0.08 + Math.random() * 0.14,
          alpha: 1,
          shape,
        });
      }
    };

    const W = window.innerWidth;
    const H = window.innerHeight;

    // Wave 1: Dual side cannons + center celebration pop
    spawnBurst(W * 0.08, H * 0.72, 65, -78, -28, 11, 23);
    spawnBurst(W * 0.92, H * 0.72, 65, -152, -102, 11, 23);
    spawnBurst(W * 0.5, H * 0.42, 48, -165, -15, 7, 17);

    // Wave 2: Secondary burst
    const t1 = window.setTimeout(() => {
      spawnBurst(W * 0.16, H * 0.6, 40, -82, -32, 10, 19);
      spawnBurst(W * 0.84, H * 0.6, 40, -148, -98, 10, 19);
    }, 340);

    // Wave 3: Top gentle paper shower
    const t2 = window.setTimeout(() => {
      for (let i = 0; i < 45; i++) {
        spawnBurst(Math.random() * W, -12, 1, 70, 110, 2.5, 6);
      }
    }, 760);

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = 0;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.vx *= 0.988;
        p.vy = p.vy * 0.992 + 0.34;
        p.x += p.vx + Math.sin(p.tilt) * 0.65;
        p.y += p.vy;
        p.rot += p.vRot;
        p.tilt += p.vTilt;

        if (elapsed > 3200) {
          p.alpha = Math.max(0, p.alpha - 0.018);
        }

        if (p.alpha > 0.01 && p.y < window.innerHeight + 40) {
          alive++;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillStyle = p.color;
          if (p.shape === "circle") {
            ctx.beginPath();
            ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          }
          ctx.restore();
        }
      }

      if (alive > 0 || elapsed < 1200) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      window.removeEventListener("resize", resize);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[95]"
    />
  );
}

interface TxStatusModalProps {
  tx: TxModalState | null;
  onClose: () => void;
}

export function TxStatusModal({ tx, onClose }: TxStatusModalProps) {
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    setCopiedHash(false);
  }, [tx?.txHash, tx?.phase]);

  const isLoading =
    tx?.phase === "signing" || tx?.phase === "broadcasting" || tx?.phase === "syncing";
  const isSuccess = tx?.phase === "success";
  const isError = tx?.phase === "error";

  const steps = [
    {
      id: "signing",
      label: "Approve in Adena Wallet",
      done:
        tx?.phase === "broadcasting" ||
        tx?.phase === "syncing" ||
        tx?.phase === "success",
      active: tx?.phase === "signing",
    },
    {
      id: "broadcasting",
      label: "Broadcast & confirm on Gno.land",
      done: tx?.phase === "syncing" || tx?.phase === "success",
      active: tx?.phase === "broadcasting",
    },
    {
      id: "syncing",
      label: "Sync live on-chain state",
      done: tx?.phase === "success",
      active: tx?.phase === "syncing",
    },
  ];

  const handleCopyHash = () => {
    if (!tx?.txHash) return;
    navigator.clipboard?.writeText(tx.txHash).catch(() => {});
    setCopiedHash(true);
    window.setTimeout(() => setCopiedHash(false), 1800);
  };

  return (
    <>
      {isSuccess && <ConfettiCanvas active />}
      <AnimatePresence>
        {tx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => {
              if (!isLoading) onClose();
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={isSuccess ? tx.successHeadline : tx.actionTitle}
              initial={{ opacity: 0, scale: 0.92, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl sm:p-7"
            >
              {!isLoading && (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close transaction modal"
                  className="absolute right-4 top-4 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}

              {/* LOADING STATE */}
              {isLoading && (
                <div className="text-center">
                  <div className="relative mx-auto mb-5 flex h-16 w-16 items-center justify-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-0 rounded-full border-2 border-[var(--border)] border-t-[var(--accent)]"
                    />
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Loader2 className="h-5 w-5 animate-spin" />
                    </div>
                  </div>

                  <h3 className="font-display text-2xl font-bold tracking-tight text-[var(--fg)]">
                    {tx.actionTitle}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">{tx.actionSubtitle}</p>

                  <div className="mt-6 space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-4 text-left">
                    {steps.map((step) => (
                      <div key={step.id} className="flex items-center gap-3 text-sm">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
                            step.done
                              ? "bg-emerald-500/20 text-emerald-500"
                              : step.active
                                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                : "bg-[var(--border)] text-[var(--muted)]"
                          }`}
                        >
                          {step.done ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : step.active ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />
                          )}
                        </span>
                        <span
                          className={
                            step.done
                              ? "text-[var(--fg)] line-through opacity-65"
                              : step.active
                                ? "font-semibold text-[var(--fg)]"
                                : "text-[var(--muted)]"
                          }
                        >
                          {step.label}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="mt-4 text-xs text-[var(--muted)]">
                    Keep this window open while the transaction finishes.
                  </p>
                </div>
              )}

              {/* FESTIVE SUCCESS STATE */}
              {isSuccess && (
                <div className="text-center">
                  <motion.div
                    initial={{ scale: 0.4, rotate: -14 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 420, damping: 18 }}
                    className="relative mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]"
                  >
                    <motion.div
                      initial={{ scale: 0.85, opacity: 0.9 }}
                      animate={{ scale: 1.5, opacity: 0 }}
                      transition={{ duration: 0.9, ease: "easeOut" }}
                      className="absolute inset-0 rounded-full border-2 border-[var(--accent)]"
                    />
                    <PartyPopper className="h-9 w-9" />
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  </motion.div>

                  <motion.h3
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 }}
                    className="font-display text-2xl font-bold tracking-tight text-[var(--fg)] sm:text-3xl"
                  >
                    {tx.successHeadline}
                  </motion.h3>
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.14 }}
                    className="mt-2 text-sm leading-relaxed text-[var(--muted)]"
                  >
                    {tx.successMessage}
                  </motion.p>

                  {tx.txHash && tx.txHash !== "submitted" && (
                    <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/80 px-3.5 py-2.5 text-xs">
                      <span className="truncate font-mono text-[var(--muted)]">
                        Tx: {tx.txHash.slice(0, 12)}...{tx.txHash.slice(-10)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyHash}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-medium text-[var(--fg)] transition hover:bg-[var(--surface)]"
                      >
                        {copiedHash ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                    {tx.primaryCtaLabel && tx.onPrimaryCta && (
                      <button
                        type="button"
                        onClick={() => {
                          const fn = tx.onPrimaryCta;
                          onClose();
                          fn?.();
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)]"
                      >
                        <Sparkles className="h-4 w-4" />
                        {tx.primaryCtaLabel}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className={`inline-flex items-center justify-center rounded-xl px-4 py-3 text-sm font-semibold transition ${
                        tx.primaryCtaLabel
                          ? "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--fg)] hover:border-[var(--fg)]/30"
                          : "flex-1 bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)]"
                      }`}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}

              {/* ERROR STATE */}
              {isError && (
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-500/15 text-red-500">
                    <AlertCircle className="h-7 w-7" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[var(--fg)]">
                    Transaction not completed
                  </h3>
                  <p className="mt-2 break-words text-sm text-[var(--muted)]">
                    {tx.errorMessage || "The transaction was rejected or failed on-chain."}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--fg)] transition hover:border-[var(--fg)]/30"
                  >
                    Close
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
