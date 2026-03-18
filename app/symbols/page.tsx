"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/terminal/Header";
import { NEPSE_SYMBOLS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const SYMBOL_SECTORS: Record<string, string> = {
  NABIL: "Banking",
  SCB: "Banking",
  EBL: "Banking",
  NICA: "Insurance",
  NTC: "Telecom",
  NLIC: "Insurance",
  SBI: "Banking",
  GBIME: "Banking",
  HBL: "Banking",
  SHIVM: "Industrial",
};

export default function SymbolsPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [sectorFilter, setSectorFilter] = useState("ALL");

  const sectors = ["ALL", ...Array.from(new Set(Object.values(SYMBOL_SECTORS)))];

  const filteredSymbols = NEPSE_SYMBOLS.filter((symbol) => {
    const matchesSearch = symbol.toLowerCase().includes(search.toLowerCase());
    const sector = SYMBOL_SECTORS[symbol] || "Other";
    const matchesSector = sectorFilter === "ALL" || sector === sectorFilter;
    return matchesSearch && matchesSector;
  });

  const handleSymbolClick = (symbol: string) => {
    router.push(`/terminal?symbol=${symbol}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-6">SYMBOLS</h1>

          {/* Search and Filters */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 mb-6">
            <div className="mb-4">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search symbol..."
                className="w-full px-3 py-2 bg-[#0a0a0f] border border-[#1e1e3a] rounded text-sm font-mono text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-cyan-500/50"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {sectors.map((sector) => (
                <button
                  key={sector}
                  onClick={() => setSectorFilter(sector)}
                  className={`px-3 py-1.5 rounded text-[10px] font-mono tracking-widest transition-colors ${
                    sectorFilter === sector
                      ? "bg-cyan-500/20 border border-cyan-500/30 text-cyan-400"
                      : "bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700"
                  }`}
                >
                  {sector}
                </button>
              ))}
            </div>
          </div>

          {/* Symbols Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {filteredSymbols.map((symbol) => (
              <button
                key={symbol}
                onClick={() => handleSymbolClick(symbol)}
                className="p-4 bg-[#0f0f1a] border border-[#1e1e3a] rounded hover:border-cyan-500/50 transition-colors group"
              >
                <p className="font-mono font-bold text-sm text-cyan-400 group-hover:text-cyan-300">
                  {symbol}
                </p>
                <p className="text-[10px] text-zinc-500 font-mono mt-1">
                  {SYMBOL_SECTORS[symbol] || "Other"}
                </p>
              </button>
            ))}
          </div>

          {filteredSymbols.length === 0 && (
            <div className="text-center py-12">
              <p className="text-zinc-500 font-mono text-sm">No symbols matching your filters</p>
            </div>
          )}

          <div className="mt-6 text-center text-[10px] text-zinc-500 font-mono">
            {filteredSymbols.length} of {NEPSE_SYMBOLS.length} symbols
          </div>
        </div>
      </main>
    </div>
  );
}
