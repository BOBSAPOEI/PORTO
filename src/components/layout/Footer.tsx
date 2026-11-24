"use client";

export function Footer() {
  return (
    <footer className="border-t border-[var(--border)] px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-6 sm:px-10 sm:py-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 text-xs text-[var(--muted)] sm:flex-row sm:gap-3">
        <p>© {new Date().getFullYear()} Muhammad Satriadji Mukti.</p>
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
