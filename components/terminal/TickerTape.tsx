"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface TickerItem {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
}

export function TickerTape() {
  const [tickers, setTickers] = useState<TickerItem[]>([]);

  useEffect(() => {
    // Mock data for now - will be replaced with real NEPSE feed later
    const mockData: TickerItem[] = [
      { symbol: "NABIL", price: 1285.00, change: 5.50, changePercent: 0.43 },
      { symbol: "NTC", price: 124.50, change: -2.00, changePercent: -1.59 },
      { symbol: "SCB", price: 612.00, change: 8.00, changePercent: 1.32 },
      { symbol: "GBIME", price: 486.50, change: 3.50, changePercent: 0.72 },
      { symbol: "HBL", price: 1542.00, change: -5.00, changePercent: -0.32 },
      { symbol: "NLIC", price: 962.00, change: 12.00, changePercent: 1.26 },
      { symbol: "EIC", price: 2156.00, change: 15.00, changePercent: 0.70 },
      { symbol: "ICFC", price: 385.00, change: -1.50, changePercent: -0.39 },
    ];
    setTickers(mockData);
  }, []);

  if (tickers.length === 0) return null;

  // Duplicate the list for seamless looping
  const duplicatedTickers = [...tickers, ...tickers];

  return (
    <div className="fixed top-12 left-0 right-0 h-8 bg-[#0a0a0f] border-b border-zinc-800 z-40 overflow-hidden">
      <style>{`
        @keyframes scroll-left {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .ticker-scroll {
          animation: scroll-left 60s linear infinite;
        }
        .ticker-scroll:hover {
          animation-play-state: paused;
        }
      `}
      </style>
      
      <div className="ticker-scroll flex h-full whitespace-nowrap">
        {duplicatedTickers.map((ticker, idx) => (
          <div
            key={`${ticker.symbol}-${idx}`}
            className="flex items-center gap-2 px-4 py-1.5 flex-none border-r border-zinc-900 group hover:bg-zinc-900/50 transition-colors cursor-pointer"
          >
            <span className="font-mono font-bold text-xs text-zinc-300 w-12">{ticker.symbol}</span>
            <span className="font-mono text-xs text-zinc-400 w-16 text-right">${ticker.price.toFixed(2)}</span>
            <div
              className={cn(
                "font-mono text-xs font-semibold w-12 text-right",
                ticker.changePercent > 0
                  ? "text-emerald-400"
                  : ticker.changePercent < 0
                  ? "text-rose-400"
                  : "text-zinc-500"
              )}
            >
              {ticker.changePercent > 0 ? "+" : ""}
              {ticker.changePercent.toFixed(2)}%
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
