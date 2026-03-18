"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface Signal {
  id: string;
  symbol: string;
  signal_type: "BUY" | "SELL" | "HOLD";
  confidence: number;
  details: string;
  timestamp: string;
  // Included directly for UI (fetched/joined in a real app)
  price: number;
  changePercent: number;
  isNew?: boolean;
}

interface SignalRecord {
  symbol: string;
  signal_type: "BUY" | "SELL" | "HOLD";
  confidence: number;
  details: string;
  timestamp: string;
}

export function StrategySignalsPanel() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [filter, setFilter] = useState<"ALL" | "BUY" | "SELL" | "HOLD">("ALL");

  useEffect(() => {
    const fetchSignals = async () => {
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(20);

      // Map to UI model. In real app, price/change would come via join or realtime prices
      if (!error && data && data.length > 0) {
        const mapped = data.map(d => ({
          ...d,
          price: 999, // placeholder fallbacks
          changePercent: 0,
          id: d.symbol + d.timestamp // generate temp ID
        })) as Signal[];
        setSignals(prev => mapped.length > 0 ? mapped.slice(0, 30) : prev);
      }
    };
    fetchSignals();

    const channel = supabase.channel('signals_live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'signals' },
        (payload: { new: SignalRecord }) => {
          const newSignal = payload.new;
          setSignals(prev => {
            const mappedNew: Signal = {
              id: newSignal.symbol + newSignal.timestamp,
              symbol: newSignal.symbol,
              signal_type: newSignal.signal_type,
              confidence: newSignal.confidence,
              details: newSignal.details,
              timestamp: newSignal.timestamp,
              price: 1000, // placeholder since we don't have current price natively here
              changePercent: 0,
              isNew: true // trigger flash animation
            };
            
            // clear 'isNew' flag after animation completes
            setTimeout(() => {
                setSignals(s => s.map(sig => sig.id === mappedNew.id ? { ...sig, isNew: false } : sig));
            }, 1500);

            return [mappedNew, ...prev].slice(0, 50);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredSignals = signals.filter(s => filter === "ALL" || s.signal_type === filter);
  
  const buyCount = signals.filter(s => s.signal_type === "BUY").length;
  const sellCount = signals.filter(s => s.signal_type === "SELL").length;
  const holdCount = signals.filter(s => s.signal_type === "HOLD").length;

  const getSignalColor = (type: string) => {
    switch(type) {
      case "BUY": return "#00ff88"; // green
      case "SELL": return "#ff3366"; // red
      case "HOLD": return "#ffaa00"; // yellow
      default: return "#7878a0";
    }
  };

  return (
    <div className="flex flex-col h-full space-y-2">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes flashRow {
          0% { background-color: rgba(0, 212, 255, 0.4); }
          100% { background-color: transparent; }
        }
        .animate-flash {
          animation: flashRow 1.5s ease-out forwards;
        }
      `}} />

      {/* Top Controls: Filter Tabs & Counts */}
      <div className="flex justify-between items-center border-b border-[#1e1e3a] pb-2">
        {/* Tabs */}
        <div className="flex space-x-1 border border-[#1e1e3a] rounded p-0.5 bg-[#0a0a0f]">
          {(["ALL", "BUY", "SELL", "HOLD"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`text-[10px] font-mono px-2 py-0.5 rounded transition-colors ${
                filter === tab 
                  ? "bg-[#1e1e3a] text-zinc-100" 
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Counts Summary */}
        <div className="flex space-x-3 text-[10px] font-mono font-bold border border-[#1e1e3a] px-2 py-1 rounded">
          <span className="text-[#00ff88]">BUY {buyCount}</span>
          <span className="text-zinc-600">|</span>
          <span className="text-[#ffaa00]">HOLD {holdCount}</span>
          <span className="text-zinc-600">|</span>
          <span className="text-[#ff3366]">SELL {sellCount}</span>
        </div>
      </div>

      {/* Table Header */}
      <div className="grid grid-cols-[1fr_1fr_1.5fr_1fr_1fr] md:grid-cols-[1fr_1.2fr_1.5fr_1fr_1.2fr_1.5fr] gap-2 text-[10px] text-zinc-500 font-mono tracking-widest uppercase border-b border-[#1e1e3a]/50 pb-1 px-2">
        <span>Symbol</span>
        <span>Signal</span>
        <span className="hidden md:block">Confidence</span>
        <span className="text-right">Price</span>
        <span className="text-right hidden sm:block">Change</span>
        <span className="text-right">Time</span>
      </div>

      {/* Signals List */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-[#1e1e3a] scrollbar-track-transparent">
        {filteredSignals.map((sig, i) => (
          <div 
             key={sig.id} 
             className={`grid grid-cols-[1fr_1fr_1.5fr_1fr_1fr] md:grid-cols-[1fr_1.2fr_1.5fr_1fr_1.2fr_1.5fr] gap-2 items-center text-xs font-mono py-2 px-2 border-b border-[#1e1e3a]/30 transition-colors
             ${i % 2 === 0 ? 'bg-[#0a0a0f]' : 'bg-[#0f0f1a]'}
             ${sig.isNew ? 'animate-flash' : 'hover:bg-[#1a1a2e]'}
             `}
          >
            {/* Symbol */}
            <span className="text-zinc-100 font-bold">{sig.symbol}</span>
            
            {/* Signal Badge */}
            <span className={`px-1.5 py-0.5 rounded border text-[10px] w-fit font-bold`} style={{
              color: getSignalColor(sig.signal_type),
              borderColor: `${getSignalColor(sig.signal_type)}40`, // 40 hex is ~25% opacity
              backgroundColor: `${getSignalColor(sig.signal_type)}15`
            }}>
              {sig.signal_type}
            </span>

            {/* Confidence */}
            <div className="hidden md:flex flex-col justify-center space-y-1">
               <span className="text-[10px] text-zinc-400">{(sig.confidence * 100).toFixed(0)}%</span>
               <div className="w-16 h-1 bg-[#1e1e3a] rounded-full overflow-hidden">
                 <div 
                   className="h-full rounded-full" 
                   style={{ width: `${sig.confidence * 100}%`, backgroundColor: getSignalColor(sig.signal_type) }}
                 />
               </div>
            </div>

            {/* Price */}
            <span className="text-right text-zinc-300">
              {sig.price.toFixed(2)}
            </span>

            {/* Change % */}
            <span className={`text-right hidden sm:block ${sig.changePercent > 0 ? "text-[#00ff88]" : sig.changePercent < 0 ? "text-[#ff3366]" : "text-zinc-500"}`}>
              {sig.changePercent > 0 ? "+" : ""}{sig.changePercent.toFixed(2)}%
            </span>

            {/* Time */}
            <span className="text-right text-[10px] text-zinc-500">
               {new Date(sig.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}
        {filteredSignals.length === 0 && (
          <div className="text-center text-zinc-600 font-mono text-xs py-10">
            NO SIGNALS FOUND
          </div>
        )}
      </div>
    </div>
  );
}
