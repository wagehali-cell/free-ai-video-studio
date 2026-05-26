"use client";

import Link from "next/link";
import { Clapperboard, History, Plus } from "lucide-react";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink text-slate-100">
      <header className="border-b border-line bg-ink/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-aqua text-ink">
              <Clapperboard size={22} />
            </span>
            <span>
              <span className="block text-lg font-semibold">Free AI Video Studio</span>
              <span className="block text-xs text-slate-400">Local-first video generation</span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link className="rounded-md border border-line px-3 py-2 text-sm text-slate-200 hover:border-aqua" href="/history">
              <History className="mr-2 inline" size={16} />
              History
            </Link>
            <Link className="rounded-md bg-lime px-3 py-2 text-sm font-semibold text-ink hover:bg-aqua" href="/create">
              <Plus className="mr-2 inline" size={16} />
              New
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
