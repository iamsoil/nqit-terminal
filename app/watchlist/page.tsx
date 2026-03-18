"use client";

import { Header } from "@/components/terminal/Header";

export const dynamic = "force-dynamic";

export default function WatchlistPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="text-center py-12">
          <h1 className="text-3xl font-mono font-bold tracking-widest mb-2">WATCHLIST</h1>
          <p className="text-zinc-500 font-mono text-sm">Feature coming soon...</p>
        </div>
      </main>
    </div>
  );
}
