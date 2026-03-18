"use client";

import { Header } from "@/components/terminal/Header";

export const dynamic = "force-dynamic";

export default function NewsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-4">NEWS</h1>
          
          {/* Filter Buttons */}
          <div className="flex gap-2 mb-6 flex-wrap">
            <button className="px-3 py-1.5 rounded text-[10px] font-mono tracking-widest bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/30 transition-colors">
              ALL
            </button>
            <button className="px-3 py-1.5 rounded text-[10px] font-mono tracking-widest bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 transition-colors">
              HIGH
            </button>
            <button className="px-3 py-1.5 rounded text-[10px] font-mono tracking-widest bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 transition-colors">
              MEDIUM
            </button>
            <button className="px-3 py-1.5 rounded text-[10px] font-mono tracking-widest bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 transition-colors">
              LOW
            </button>
          </div>

          {/* News Feed */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6 text-center">
            <h2 className="text-lg font-mono mb-2">Latest News</h2>
            <p className="text-zinc-500 font-mono text-sm">Loading news from Nepal market sources...</p>
          </div>
        </div>
      </main>
    </div>
  );
}
