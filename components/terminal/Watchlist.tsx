"use client";

import { useEffect, useState, useCallback } from "react";
import { useWorkspace, WatchlistGroup } from "@/contexts/WorkspaceContext";
import { cn } from "@/lib/utils";

interface WatchlistItem {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  volume: number;
}

const watchlistGroups: Record<WatchlistGroup, WatchlistItem[]> = {
  banks: [
    { symbol: "NABIL", price: 1285.00, change: 5.50, changePercent: 0.43, volume: 145820 },
    { symbol: "SCB", price: 612.00, change: 8.00, changePercent: 1.32, volume: 89240 },
    { symbol: "GBIME", price: 486.50, change: 3.50, changePercent: 0.72, volume: 112560 },
    { symbol: "HBL", price: 1542.00, change: -5.00, changePercent: -0.32, volume: 45600 },
  ],
  insurance: [
    { symbol: "NLIC", price: 962.00, change: 12.00, changePercent: 1.26, volume: 67890 },
    { symbol: "EIC", price: 2156.00, change: 15.00, changePercent: 0.70, volume: 32100 },
    { symbol: "ICFC", price: 385.00, change: -1.50, changePercent: -0.39, volume: 58900 },
  ],
  hydro: [
    { symbol: "HPDL", price: 425.00, change: 2.00, changePercent: 0.47, volume: 78420 },
    { symbol: "NEA", price: 512.50, change: -3.50, changePercent: -0.68, volume: 45200 },
    { symbol: "UPPER", price: 632.00, change: 8.50, changePercent: 1.37, volume: 92150 },
  ],
  others: [
    { symbol: "NTC", price: 124.50, change: -2.00, changePercent: -1.59, volume: 234560 },
    { symbol: "TCIL", price: 287.50, change: 4.00, changePercent: 1.41, volume: 98760 },
  ],
};

export function Watchlist() {
  const { workspace, setSelectedSymbol, setActiveWatchlistGroup } = useWorkspace();
  const [selectedInGroup, setSelectedInGroup] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  const currentGroup = watchlistGroups[workspace.activeWatchlistGroup];

  const handleSelectSymbol = useCallback((item: WatchlistItem) => {
    setSelectedSymbol(item.symbol);
  }, [setSelectedSymbol]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only process if watchlist is focused or in terminal mode
      if (!isFocused && !e.ctrlKey && !e.metaKey && e.key !== "Enter") return;

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          setSelectedInGroup(prev => (prev - 1 + currentGroup.length) % currentGroup.length);
          break;
        case "ArrowDown":
          e.preventDefault();
          setSelectedInGroup(prev => (prev + 1) % currentGroup.length);
          break;
        case "Enter":
          if (currentGroup[selectedInGroup]) {
            e.preventDefault();
            handleSelectSymbol(currentGroup[selectedInGroup]);
          }
          break;
        case "1":
        case "2":
        case "3":
        case "4":
          const groupMap: Record<string, WatchlistGroup> = {
            "1": "banks",
            "2": "insurance",
            "3": "hydro",
            "4": "others",
          };
          if (groupMap[e.key]) {
            e.preventDefault();
            setActiveWatchlistGroup(groupMap[e.key]);
            setSelectedInGroup(0);
          }
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentGroup, selectedInGroup, isFocused, handleSelectSymbol, setActiveWatchlistGroup]);

  return (
    <div
      className="h-full w-full flex flex-col bg-[#0b0b12]"
      onMouseEnter={() => setIsFocused(true)}
      onMouseLeave={() => setIsFocused(false)}
    >
      {/* Group Tabs */}
      <div className="flex border-b border-zinc-800 p-2 gap-2 bg-[#0a0a0f]/50 flex-shrink-0">
        {(["banks", "insurance", "hydro", "others"] as WatchlistGroup[]).map((group, idx) => (
          <button
            key={group}
            onClick={() => {
              setActiveWatchlistGroup(group);
              setSelectedInGroup(0);
            }}
            className={cn(
              "px-2.5 py-1 rounded text-xs font-mono font-semibold transition-colors",
              workspace.activeWatchlistGroup === group
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                : "bg-zinc-900/30 text-zinc-500 hover:bg-zinc-900/50 border border-transparent"
            )}
            title={`Press ${idx + 1} to switch`}
          >
            {group.charAt(0).toUpperCase() + group.slice(1)} ({idx + 1})
          </button>
        ))}
      </div>

      {/* Watchlist Header */}
      <div className="grid grid-cols-[80px_100px_80px_100px] gap-2 px-3 py-2 border-b border-zinc-800 bg-[#0a0a0f]/30 flex-shrink-0 text-xs font-mono font-semibold text-zinc-600 uppercase tracking-wider">
        <div>Symbol</div>
        <div className="text-right">Price</div>
        <div className="text-right">Change %</div>
        <div className="text-right">Volume</div>
      </div>

      {/* Watchlist Items */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        {currentGroup.map((item, idx) => (
          <button
            key={item.symbol}
            onClick={() => {
              setSelectedInGroup(idx);
              handleSelectSymbol(item);
            }}
            className={cn(
              "w-full grid grid-cols-[80px_100px_80px_100px] gap-2 px-3 py-2.5 border-b border-zinc-900 text-xs font-mono transition-colors text-left",
              idx === selectedInGroup
                ? "bg-cyan-500/15 border-l-2 border-l-cyan-500"
                : "hover:bg-zinc-900/30"
            )}
          >
            <div className={cn(
              "font-semibold",
              workspace.selectedSymbol === item.symbol ? "text-cyan-400" : "text-zinc-200"
            )}>
              {item.symbol}
            </div>
            <div className="text-right text-zinc-400">
              ${item.price.toFixed(2)}
            </div>
            <div className={cn(
              "text-right font-semibold",
              item.changePercent > 0
                ? "text-emerald-400"
                : item.changePercent < 0
                ? "text-rose-400"
                : "text-zinc-500"
            )}>
              {item.changePercent > 0 ? "+" : ""}
              {item.changePercent.toFixed(2)}%
            </div>
            <div className="text-right text-zinc-500">
              {(item.volume / 1000).toFixed(0)}K
            </div>
          </button>
        ))}
      </div>

      {/* Hotkeys Help */}
      <div className="border-t border-zinc-800 bg-[#0a0a0f]/30 p-2 text-xs text-zinc-600 font-mono space-y-1 flex-shrink-0">
        <div>↑↓ Navigate • Enter Select • 1-4 Groups</div>
      </div>
    </div>
  );
}
