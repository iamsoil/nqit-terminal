"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { cn } from "@/lib/utils";

const SearchBar = dynamic(() => import("./SearchBar").then(mod => ({ default: mod.SearchBar })), { ssr: false });

export function Header() {
  const [time, setTime] = useState("");
  const [isMarketOpen, setIsMarketOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kathmandu",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });
      const ktmTime = formatter.format(now);
      setTime(ktmTime);

      const [hours, minutes] = ktmTime.split(':').map(Number);
      const currentTime = hours * 100 + minutes;
      
      // NEPSE: Sun-Thu 11:00-15:00. This is a simple time check.
      setIsMarketOpen(currentTime >= 1100 && currentTime <= 1500);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="fixed top-0 left-0 right-0 h-12 px-4 border-b border-zinc-800 bg-[#0b0b12] text-zinc-200 flex items-center justify-between z-50 shadow-[0_0_20px_rgba(0,0,0,0.3)]">
      {/* LEFT SIDE: Logo */}
      <div className="flex items-center gap-4">
        <Link href="/" className="font-mono text-lg font-bold tracking-wider text-cyan-400 hover:text-cyan-300 transition-colors drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]">
          NQIT
        </Link>
      </div>

      {/* CENTER: Search Bar */}
      <div className="flex-1 max-w-[400px] flex justify-center">
        <SearchBar />
      </div>

      {/* RIGHT SIDE: Market Status + Clock */}
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex items-center gap-1.5 px-2 py-1 rounded-[2px] border font-mono text-[9px] font-bold tracking-widest",
            isMarketOpen
              ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400"
              : "bg-rose-500/5 border-rose-500/20 text-rose-400"
          )}
        >
          <div className={cn("w-1.5 h-1.5 rounded-full", isMarketOpen ? "bg-emerald-500 animate-pulse" : "bg-rose-500")} />
          <span className="hidden sm:inline">{isMarketOpen ? "OPEN" : "CLOSED"}</span>
        </div>

        {/* Clock */}
        <div className="text-xs font-mono text-zinc-400 tracking-widest min-w-[60px] text-right">
          {time}
        </div>

        {/* Separator */}
        <div className="w-px h-6 bg-zinc-800" />

        {/* User Menu */}
        <button className="p-2 hover:bg-zinc-900/50 rounded-lg transition-colors">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-600 to-cyan-800" />
        </button>
      </div>
    </header>
  );
}



