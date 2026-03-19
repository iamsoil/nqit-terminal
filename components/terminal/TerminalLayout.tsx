"use client";

import { useState, useEffect } from "react";
import { Header } from "./Header";
import { NavigationRail } from "./NavigationRail";
import { TickerTape } from "./TickerTape";
import { CommandPalette } from "./CommandPalette";
import { WorkspaceMenu } from "./WorkspaceMenu";
import { DashboardGrid } from "../layout/DashboardGrid";

export function TerminalLayout() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <div className="relative w-screen h-screen bg-[#07070b] text-zinc-100 font-sans selection:bg-cyan-500/30 overflow-hidden">
      {/* Fixed Header */}
      <Header />

      {/* Workspace Menu (top right) */}
      <div className="fixed top-3 right-4 z-40">
        <WorkspaceMenu />
      </div>

      {/* Ticker Tape */}
      <TickerTape />

      {/* Fixed Navigation Rail */}
      <NavigationRail />

      {/* Command Palette Overlay */}
      <CommandPalette />

      {/* Main Content Area */}
      <main className="fixed left-20 top-20 right-0 bottom-0 overflow-hidden">
        <DashboardGrid />
      </main>
    </div>
  );
}




