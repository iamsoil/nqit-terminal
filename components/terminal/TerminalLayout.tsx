"use client";

import { useState, useEffect } from "react";
import { Header } from "./Header";
import { DashboardGrid } from "../layout/DashboardGrid";

export function TerminalLayout() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) return null;

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100 font-sans selection:bg-cyan-500/30">
      <Header />
      <main className="flex-1 overflow-hidden">
        <DashboardGrid />
      </main>
    </div>
  );
}




