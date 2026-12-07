import React from "react";
import { isAdenaInstalled } from "@/lib/adena";

interface WalletGateProps {
  title: string;
  description: string;
  onConnect: () => void;
}

export const WalletGate: React.FC<WalletGateProps> = ({
  title,
  description,
  onConnect,
}) => {
  const installed = isAdenaInstalled();

  return (
    <div
      className="mx-auto max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center"
      style={{ boxShadow: "var(--shadow-sm)" }}
    >
      <h2 className="font-display text-2xl font-semibold text-[var(--fg)]">{title}</h2>
      <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p>

      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={onConnect}
          className="w-full rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] hover:opacity-95 cursor-pointer"
        >
          Connect Wallet
        </button>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs text-[var(--muted)]">
          {!installed && (
            <a
              href="https://adena.app"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[var(--fg)]"
            >
              Get Adena
            </a>
          )}
          <a
            href="https://faucet.gno.land"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[var(--fg)]"
          >
            Faucet
          </a>
        </div>
      </div>
    </div>
  );
};
