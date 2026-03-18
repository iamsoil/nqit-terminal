"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/terminal/Header";

export const dynamic = "force-dynamic";

interface SystemStatus {
  service: string;
  status: "healthy" | "warning" | "error" | "loading";
  lastUpdate: string;
  duration?: string;
}

export default function MonitorPage() {
  const [systemStatus, setSystemStatus] = useState<SystemStatus[]>([
    { service: "NEPSE Scraper", status: "loading", lastUpdate: "—", duration: "—" },
    { service: "News Aggregator", status: "loading", lastUpdate: "—", duration: "—" },
    { service: "Forecast Engine", status: "loading", lastUpdate: "—", duration: "—" },
    { service: "Strategy Engine", status: "loading", lastUpdate: "—", duration: "—" },
    { service: "Cron Handler", status: "loading", lastUpdate: "—", duration: "—" },
    { service: "Realtime Channel", status: "loading", lastUpdate: "—", duration: "—" }
  ]);

  const [errorLogs] = useState<string[]>([]);

  useEffect(() => {
    // Simulate fetching system status
    const timer = setTimeout(() => {
      setSystemStatus([
        { service: "NEPSE Scraper", status: "healthy", lastUpdate: "2 mins ago", duration: "1.2s" },
        { service: "News Aggregator", status: "healthy", lastUpdate: "3 mins ago", duration: "2.1s" },
        { service: "Forecast Engine", status: "healthy", lastUpdate: "15 mins ago", duration: "3.4s" },
        { service: "Strategy Engine", status: "healthy", lastUpdate: "5 mins ago", duration: "1.8s" },
        { service: "Cron Handler", status: "healthy", lastUpdate: "1 min ago", duration: "0.5s" },
        { service: "Realtime Channel", status: "healthy", lastUpdate: "now", duration: "—" }
      ]);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy": return "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
      case "warning": return "text-yellow-400 bg-yellow-500/10 border-yellow-500/20";
      case "error": return "text-rose-400 bg-rose-500/10 border-rose-500/20";
      default: return "text-zinc-400 bg-zinc-800 border-zinc-700";
    }
  };

  const getStatusIndicator = (status: string) => {
    switch (status) {
      case "healthy": return "●";
      case "warning": return "◐";
      case "error": return "◯";
      default: return "○";
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-6">SYSTEM MONITOR</h1>

          {/* System Status Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {systemStatus.map((item) => (
              <div key={item.service} className={`border rounded p-4 ${getStatusColor(item.status)}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-sm">{item.service}</span>
                  <span className="text-lg">{getStatusIndicator(item.status)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
                  <div>
                    <span className="text-zinc-500">Last Run:</span>
                    <span className="block text-zinc-300">{item.lastUpdate}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Duration:</span>
                    <span className="block text-zinc-300">{item.duration}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Error Logs */}
          <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-6">
            <h2 className="text-lg font-mono font-bold mb-4">ERROR LOGS (Last 20)</h2>
            {errorLogs.length === 0 ? (
              <p className="text-zinc-500 font-mono text-[10px]">No errors logged. All systems operational.</p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {errorLogs.map((log, idx) => (
                  <div key={idx} className="text-[10px] font-mono text-rose-400 p-2 bg-[#0a0a0f] rounded border border-[#1e1e3a]">
                    {log}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 text-center">
              <p className="text-[10px] text-zinc-500 font-mono mb-2">UPTIME</p>
              <p className="text-xl font-mono font-bold text-emerald-400">99.8%</p>
            </div>
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 text-center">
              <p className="text-[10px] text-zinc-500 font-mono mb-2">SCRAPES TODAY</p>
              <p className="text-xl font-mono font-bold text-cyan-400">142</p>
            </div>
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 text-center">
              <p className="text-[10px] text-zinc-500 font-mono mb-2">ARTICLES</p>
              <p className="text-xl font-mono font-bold text-cyan-400">1,247</p>
            </div>
            <div className="bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 text-center">
              <p className="text-[10px] text-zinc-500 font-mono mb-2">AVG LATENCY</p>
              <p className="text-xl font-mono font-bold text-emerald-400">187ms</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
