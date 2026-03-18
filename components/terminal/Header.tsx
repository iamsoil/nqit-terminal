"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutSwitcher } from "../LayoutSwitcher";
import { cn } from "@/lib/utils";

const SearchBar = dynamic(() => import("./SearchBar").then(mod => ({ default: mod.SearchBar })), { ssr: false });

const NAV_ITEMS = [
  { name: "TERMINAL", href: "/" },
  { name: "WATCHLIST", href: "/watchlist" },
  { name: "PORTFOLIO", href: "/portfolio" },
  { name: "EVENTS", href: "/events" },
  { name: "SYMBOLS", href: "/symbols" },
  { name: "ALERTS", href: "/alerts" },
  { name: "MONITOR", href: "/monitor" },
  { name: "SETTINGS", href: "/settings" }
];

export function Header() {
  const [time, setTime] = useState("");
  const [isMarketOpen, setIsMarketOpen] = useState(false);
  const pathname = usePathname();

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
    <header className="sticky top-0 h-[48px] px-4 border-b border-[#1e1e3a] bg-[#0a0a0f] text-white flex items-center justify-between z-[100]">
      {/* LEFT SIDE: Logo & Nav */}
      <div className="flex items-center gap-6">
        <Link href="/" className="font-mono text-xl font-bold tracking-wider text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.4)]">
          NQIT
        </Link>
        <nav className="hidden md:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "relative h-[48px] flex items-center text-[10px] font-mono tracking-[0.2em] font-bold transition-colors",
                  isActive ? "text-cyan-400" : "text-zinc-500 hover:text-white"
                )}
              >
                {item.name}
                {isActive && (
                  <div className="absolute bottom-0 left-0 w-full h-[1px] bg-cyan-500 shadow-[0_0_8px_rgba(6,182,212,0.8)]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* CENTER: Search Bar */}
      <div className="flex-1 max-w-[400px] flex justify-center">
        <SearchBar />
      </div>

      {/* RIGHT SIDE: Market, Layout, Clock */}
      <div className="flex items-center gap-2">
        <div className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-[2px] border font-mono text-[9px] font-bold tracking-widest",
          isMarketOpen 
            ? "bg-emerald-500/5 border-emerald-500/20 text-emerald-400"
            : "bg-rose-500/5 border-rose-500/20 text-rose-400"
        )}>
          <div className={cn("w-1 h-1 rounded-full", isMarketOpen ? "bg-emerald-500" : "bg-rose-500")} />
          <span className="hidden sm:inline">{isMarketOpen ? "OPEN 11:00-15:00" : "MARKET CLOSED"}</span>
          <span className="sm:hidden">{isMarketOpen ? "OPEN" : "CLOSED"}</span>
        </div>
        
        <LayoutSwitcher />

        <div className="hidden lg:flex items-center gap-3 font-mono text-xs tabular-nums text-zinc-500 border-l border-[#1e1e3a] pl-4 ml-1">
          <span className="text-[9px] tracking-widest text-zinc-600">KTM</span>
          <span className="text-zinc-300 w-[74px]">{time}</span>
        </div>
      </div>
    </header>
  );
}



