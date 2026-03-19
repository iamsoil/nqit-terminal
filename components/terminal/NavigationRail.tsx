"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  TrendingUp,
  Bookmark,
  PieChart,
  Bell,
  Zap,
  BarChart3,
  Settings,
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    icon: TrendingUp,
    label: "Terminal",
    href: "/terminal",
    tooltip: "Terminal",
  },
  {
    icon: Bookmark,
    label: "Watchlist",
    href: "/watchlist",
    tooltip: "Watchlist",
  },
  {
    icon: PieChart,
    label: "Portfolio",
    href: "/portfolio",
    tooltip: "Portfolio",
  },
  {
    icon: Calendar,
    label: "Events",
    href: "/events",
    tooltip: "Events",
  },
  {
    icon: BarChart3,
    label: "Monitor",
    href: "/monitor",
    tooltip: "Monitor",
  },
  {
    icon: Bell,
    label: "Alerts",
    href: "/alerts",
    tooltip: "Alerts",
  },
  {
    icon: Zap,
    label: "Signals",
    href: "/symbols",
    tooltip: "Signals",
  },
  {
    icon: Settings,
    label: "Settings",
    href: "/settings",
    tooltip: "Settings",
  },
];

export function NavigationRail() {
  const pathname = usePathname();

  return (
    <nav className="fixed left-0 top-12 bottom-0 w-20 bg-[#0b0b12] border-r border-zinc-800 flex flex-col items-center py-6 gap-8 z-40">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            className="group relative"
            title={item.tooltip}
          >
            <div
              className={cn(
                "relative p-3 rounded-lg transition-all duration-200",
                isActive
                  ? "bg-cyan-500/10 text-cyan-400"
                  : "text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900/30"
              )}
            >
              <Icon size={20} />

              {/* Tooltip */}
              <div className="absolute left-full ml-2 top-1/2 -translate-y-1/2 bg-zinc-900 text-zinc-200 text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                {item.tooltip}
              </div>

              {/* Active indicator */}
              {isActive && (
                <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-cyan-500 rounded-l" />
              )}
            </div>
          </Link>
        );
      })}
    </nav>
  );
}
