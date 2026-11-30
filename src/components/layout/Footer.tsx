"use client";

import Link from "next/link";
import { FooterFlame } from "./FooterFlame";

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-[var(--border)] px-6 pb-[calc(env(safe-area-inset-bottom)+9rem)] pt-6 sm:px-10 sm:pb-56 sm:pt-8">
      {/* a soft stippled flame rising along the very bottom of the page */}
      <FooterFlame className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full sm:h-60" />
      <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 text-xs text-[var(--muted)] sm:flex-row sm:gap-3">
        {/* the secret door to the arcade: looks like plain text, no hover or focus hint */}
        <p>
          <Link href="/arcade" tabIndex={-1} data-secret className="cursor-text text-inherit no-underline outline-none">
            © {new Date().getFullYear()} Muhammad Satriadji Mukti.
          </Link>
        </p>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="px-3 py-3 hover:text-[var(--foreground)] sm:p-0"
        >
          Kembali ke atas ↑
        </button>
      </div>
    </footer>
  );
}
