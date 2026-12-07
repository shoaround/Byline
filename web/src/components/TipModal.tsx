import React from "react";
import { motion } from "framer-motion";
import { Coins, X } from "lucide-react";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { GnotIcon } from "@/components/GnotIcon";
import { formatGnot } from "@/lib/gno";
import type { CreatorProfile } from "@/types";

interface TipModalProps {
  open: boolean;
  onClose: () => void;
  creator: CreatorProfile;
  tipGnot: string;
  setTipGnot: (v: string) => void;
  tipMessage: string;
  setTipMessage: (v: string) => void;
  onSendTip: (e: React.FormEvent) => void;
  busy: boolean;
}

export const TipModal: React.FC<TipModalProps> = ({
  open,
  onClose,
  creator,
  tipGnot,
  setTipGnot,
  tipMessage,
  setTipMessage,
  onSendTip,
  busy,
}) => {
  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={`Tip ${creator.displayName}`}
        initial={{ opacity: 0, y: 16, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.97 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-5">
          <div className="flex items-center gap-3">
            <CreatorAvatar handle={creator.handle} displayName={creator.displayName} size="md" />
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--fg)]">
                Tip {creator.displayName}
              </h2>
              <p className="font-mono text-xs text-[var(--muted)]">
                @{creator.handle} · {formatGnot(creator.totalTipsUgnot)} received
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tip modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSendTip} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {["0.5", "1", "5"].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setTipGnot(amt)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-mono text-xs font-medium transition-colors cursor-pointer ${
                  tipGnot === amt
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--border-strong)]"
                }`}
              >
                <GnotIcon size={14} />
                {amt} GNOT
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Custom amount (GNOT)
            </label>
            <input
              type="number"
              step="any"
              min="0.000001"
              value={tipGnot}
              onChange={(e) => setTipGnot(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 font-mono text-sm text-[var(--fg)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
              Note for the supporter wall (optional)
            </label>
            <textarea
              rows={2}
              maxLength={200}
              placeholder="Say thanks or drop a note..."
              value={tipMessage}
              onChange={(e) => setTipMessage(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--fg)] placeholder:text-[var(--muted)]/60 focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            <Coins className="h-4 w-4" />
            Send {tipGnot || "0"} GNOT Direct
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
};
