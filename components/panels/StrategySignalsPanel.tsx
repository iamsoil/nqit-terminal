"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Signal {
  id: string;
  symbol: string;
  sector: string;
  signal: "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL";
  score: number;
  confidence: number;
  indicators?: Record<string, unknown>;
  sector_signal?: string;
  market_signal?: string;
  ai_comment?: string;
  price: number;
  change: number;
  created_at: string;
}

interface ExpandedSignal extends Signal {
  isExpanded?: boolean;
}

export function StrategySignalsPanel() {
  const [signals, setSignals] = useState<ExpandedSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL">("ALL");

  useEffect(() => {
    const fetchSignals = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase
          .from("signals")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(50);

        if (error) {
          console.error("Signals fetch error:", error);
          setLoading(false);
          return;
        }

        if (data) {
          setSignals(data as ExpandedSignal[]);
        }
      } catch (err) {
        console.error("Error fetching signals:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSignals();

    // Subscribe to real-time updates
    const channel = supabase
      .channel("signals_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "signals" },
        (payload: { new: Signal }) => {
          const newSignal = payload.new as ExpandedSignal;
          setSignals((prev) => [newSignal, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredSignals =
    filter === "ALL"
      ? signals
      : signals.filter((s) => s.signal === filter);

  const signalCounts = {
    "STRONG BUY": signals.filter((s) => s.signal === "STRONG BUY").length,
    BUY: signals.filter((s) => s.signal === "BUY").length,
    HOLD: signals.filter((s) => s.signal === "HOLD").length,
    SELL: signals.filter((s) => s.signal === "SELL").length,
    "STRONG SELL": signals.filter((s) => s.signal === "STRONG SELL").length,
  };

  const getSignalColor = (signal: string) => {
    switch (signal) {
      case "STRONG BUY":
        return "#00ff88"; // bright green
      case "BUY":
        return "#00d4ff"; // cyan
      case "HOLD":
        return "#ffaa00"; // orange
      case "SELL":
        return "#ff6b6b"; // light red
      case "STRONG SELL":
        return "#ff3366"; // bright red
      default:
        return "#7878a0";
    }
  };

  const toggleExpand = (id: string) => {
    setSignals((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, isExpanded: !s.isExpanded } : s
      )
    );
  };

  return (
    <div className="flex flex-col h-full space-y-2">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideIn {
          0% { opacity: 0; transform: translateY(-10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-in {
          animation: slideIn 0.3s ease-out;
        }
      `}} />

      {/* Header with filters */}
      <div className="flex justify-between items-center border-b border-[#1e1e3a] pb-2">
        {/* Filter tabs */}
        <div className="flex space-x-1 border border-[#1e1e3a] rounded p-0.5 bg-[#0a0a0f] overflow-x-auto">
          {(["ALL", "STRONG BUY", "BUY", "HOLD", "SELL", "STRONG SELL"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`text-[10px] font-mono px-2 py-0.5 rounded transition-colors whitespace-nowrap ${
                filter === tab
                  ? "bg-[#1e1e3a] text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {tab} {tab !== "ALL" && `(${signalCounts[tab]})`}
            </button>
          ))}
        </div>

        {/* Count summary */}
        <div className="text-[10px] font-mono text-zinc-500">
          {filteredSignals.length} signals
        </div>
      </div>

      {/* Signals list */}
      <div className="flex-1 overflow-y-auto space-y-2 pr-2 scrollbar-thin scrollbar-thumb-[#1e1e3a] scrollbar-track-transparent">
        {loading && !signals.length ? (
          <div className="text-center text-zinc-600 font-mono text-xs py-10">
            LOADING SIGNALS...
          </div>
        ) : filteredSignals.length === 0 ? (
          <div className="text-center text-zinc-600 font-mono text-xs py-10">
            NO SIGNALS FOUND
          </div>
        ) : (
          filteredSignals.map((sig) => (
            <div
              key={sig.id}
              className="animate-slide-in bg-[#11111a] border border-zinc-800 rounded-lg p-3 hover:border-zinc-700 transition-colors cursor-pointer"
              onClick={() => toggleExpand(sig.id)}
            >
              {/* Main row */}
              <div className="flex items-center justify-between gap-2">
                {/* Symbol & Signal */}
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="font-bold text-zinc-100 text-sm w-16">{sig.symbol}</span>
                  <span
                    className="text-xs font-mono font-bold px-2 py-1 rounded border"
                    style={{
                      color: getSignalColor(sig.signal),
                      borderColor: `${getSignalColor(sig.signal)}40`,
                      backgroundColor: `${getSignalColor(sig.signal)}15`,
                    }}
                  >
                    {sig.signal}
                  </span>
                </div>

                {/* Score & Confidence */}
                <div className="flex items-center gap-4 text-xs font-mono">
                  <div className="text-right">
                    <div className="text-zinc-200 font-bold">{sig.score.toFixed(1)}</div>
                    <div className="text-zinc-500 text-[9px]">score</div>
                  </div>

                  <div className="text-right">
                    <div
                      className="font-bold"
                      style={{
                        color: sig.confidence > 0.7 ? "#00ff88" : sig.confidence > 0.5 ? "#ffaa00" : "#ff3366",
                      }}
                    >
                      {(sig.confidence * 100).toFixed(0)}%
                    </div>
                    <div className="text-zinc-500 text-[9px]">conf</div>
                  </div>

                  {/* Price & Change */}
                  <div className="text-right min-w-20">
                    <div className="text-zinc-200">{sig.price?.toFixed(2) || "N/A"}</div>
                    <div
                      className={`text-[9px] ${
                        sig.change > 0
                          ? "text-[#00ff88]"
                          : sig.change < 0
                          ? "text-[#ff3366]"
                          : "text-zinc-500"
                      }`}
                    >
                      {sig.change > 0 ? "+" : ""} {sig.change?.toFixed(2) || "0"}%
                    </div>
                  </div>

                  {/* Expando indicator */}
                  <div className="text-zinc-500 text-xs">
                    {sig.isExpanded ? "▼" : "▶"}
                  </div>
                </div>
              </div>

              {/* Expanded details */}
              {sig.isExpanded && (
                <div className="mt-3 pt-3 border-t border-zinc-800 space-y-2 text-xs font-mono text-zinc-400">
                  {/* Sector & Market */}
                  {(sig.sector || sig.sector_signal || sig.market_signal) && (
                    <div className="flex gap-4">
                      {sig.sector && (
                        <div>
                          <span className="text-zinc-500">Sector:</span>{" "}
                          <span className="text-zinc-300">{sig.sector}</span>
                        </div>
                      )}
                      {sig.sector_signal && (
                        <div>
                          <span className="text-zinc-500">Signal:</span>{" "}
                          <span className="text-zinc-300">{sig.sector_signal}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {sig.market_signal && (
                    <div>
                      <span className="text-zinc-500">Market:</span>{" "}
                      <span className="text-zinc-300">{sig.market_signal}</span>
                    </div>
                  )}

                  {/* AI Comment */}
                  {sig.ai_comment && (
                    <div className="bg-[#0a0a0f] border border-zinc-700/50 rounded p-2 text-[11px] text-zinc-400 italic">
                      &quot;{sig.ai_comment}&quot;
                    </div>
                  )}

                  {/* Timestamp */}
                  <div className="text-zinc-600 text-[9px]">
                    {new Date(sig.created_at).toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
