"use client";

import React, { useState, useEffect } from "react";
import { MarketOverviewPanel } from "../panels/MarketOverviewPanel";
import { ChartPanel } from "../panels/ChartPanel";
import { NewsSentimentPanel } from "../panels/NewsSentimentPanel";
import { ForecastPanel } from "../panels/ForecastPanel";
import { Watchlist } from "../terminal/Watchlist";

const panelClasses = "h-full w-full rounded-lg border border-zinc-800 bg-[#0b0b12] overflow-hidden flex flex-col";
const panelHeaderClasses = "px-4 py-2 border-b border-zinc-800 bg-[#0a0a0f]/50 flex-shrink-0";
const panelContentClasses = "flex-1 p-3 overflow-auto scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent min-h-0";

export function DashboardGrid() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <div className="h-full w-full flex gap-4 bg-[#07070b] p-4 overflow-hidden">
      {/* LEFT SIDEBAR: Watchlist */}
      <div className={`${panelClasses} w-64 flex-shrink-0`}>
        <div className={panelHeaderClasses}>
          <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-widest">Watchlist</h2>
        </div>
        <div className="flex-1 overflow-hidden">
          <Watchlist />
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="flex-1 overflow-auto">
        <div className="grid grid-cols-3 grid-rows-[260px_260px_1fr] gap-4 h-full min-h-[calc(100vh-120px)]">
          
          {/* MARKET OVERVIEW (Top-Left) */}
          <div className={panelClasses}>
            <div className={panelHeaderClasses}>
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-widest">Market Overview</h2>
            </div>
            <div className={panelContentClasses}>
              <MarketOverviewPanel />
            </div>
          </div>

          {/* CHART + TECHNICALS (Top-Middle + Middle-Middle, 2×2) */}
          <div className={`${panelClasses} col-span-2 row-span-2`}>
            <div className={panelHeaderClasses}>
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-widest">Chart + Technicals</h2>
            </div>
            <div className={panelContentClasses}>
              <ChartPanel />
            </div>
          </div>

          {/* FORECAST (Top-Right) */}
          <div className={panelClasses}>
            <div className={panelHeaderClasses}>
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-widest">Forecast</h2>
            </div>
            <div className={panelContentClasses}>
              <ForecastPanel />
            </div>
          </div>

          {/* NEWS + SENTIMENT (Bottom Full Width) */}
          <div className={`${panelClasses} col-span-3 row-span-1`}>
            <div className={panelHeaderClasses}>
              <h2 className="text-xs font-mono font-semibold text-zinc-400 uppercase tracking-widest">News + Sentiment</h2>
            </div>
            <div className={panelContentClasses}>
              <NewsSentimentPanel />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

