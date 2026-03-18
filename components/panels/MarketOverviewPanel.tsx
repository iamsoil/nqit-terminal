"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface PriceData {
  symbol: string;
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  is_market_open: boolean;
}

interface ProcessedData {
  symbol: string;
  price: number;
  changeAmount: number;
  changePercent: number;
}

export function MarketOverviewPanel() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<ProcessedData[]>([]);
  const [nepseIndex] = useState({ value: 2847.32, change: 12.45, percent: 0.44 }); // mock default
  
  // Breadth fallback
  const advancing = data.filter(d => d.changePercent > 0).length;
  const declining = data.filter(d => d.changePercent < 0).length;
  const total = data.length;
  const advanceRatio = total > 0 ? (advancing / total) * 100 : 0;

  useEffect(() => {
    const fetchInitialData = async () => {
      // Setup placeholders while real data is null or empty
      const { data: dbData, error } = await supabase
        .from('prices')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(100); // Fetch top to process gainers/losers

      if (!error && dbData && dbData.length > 0) {
        // We need a proper grouping logic in real scenario; for now we use latest by symbol
        const latestBySymbol = new Map<string, PriceData>();
        dbData.forEach(d => {
           if (!latestBySymbol.has(d.symbol)) latestBySymbol.set(d.symbol, d);
        });
        
        const processed = Array.from(latestBySymbol.values()).map(p => {
          const changeAmount = p.close - p.open;
          const changePercent = p.open > 0 ? (changeAmount / p.open) * 100 : 0;
          return { symbol: p.symbol, price: p.close, changeAmount, changePercent };
        });
        
        setData(processed);
      } else {
        setData([]);
      }
      setLoading(false);
    };

    fetchInitialData();

    // Subscribe to realtime updates
    const channel = supabase.channel('prices_live')
      .on(
        'broadcast',
        { event: 'price_update' },
        (payload: { payload: { records: PriceData[] } }) => {
          if (payload.payload && payload.payload.records) {
            const updates = payload.payload.records;
            setData(prev => {
              const updatedMap = new Map(prev.map(p => [p.symbol, p]));
              updates.forEach(u => {
                const changeAmount = u.close - u.open;
                const changePercent = u.open > 0 ? (changeAmount / u.open) * 100 : 0;
                updatedMap.set(u.symbol, { symbol: u.symbol, price: u.close, changeAmount, changePercent });
              });
              return Array.from(updatedMap.values());
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const gainers = [...data].sort((a, b) => b.changePercent - a.changePercent).slice(0, 5);
  const losers = [...data].sort((a, b) => a.changePercent - b.changePercent).slice(0, 5);

  const formatNum = (num: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num);

  if (loading) {
    return (
      <div className="flex flex-col space-y-4 animate-pulse w-full h-full p-2">
        <div className="h-16 bg-[#1e1e3a] rounded w-1/2"></div>
        <div className="h-8 bg-[#1e1e3a] rounded w-full"></div>
        <div className="grid grid-cols-2 gap-4 flex-1">
          <div className="space-y-2">
            {[1,2,3,4,5].map(i => <div key={i} className="h-6 bg-[#1e1e3a] rounded w-full"></div>)}
          </div>
          <div className="space-y-2">
            {[1,2,3,4,5].map(i => <div key={i} className="h-6 bg-[#1e1e3a] rounded w-full"></div>)}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-4">
      
      {/* Top Banner: NEPSE Index */}
      <div className="flex justify-between items-start border-b border-[#1e1e3a] pb-3">
        <div>
          <div className="text-zinc-400 text-xs font-mono mb-1">NEPSE INDEX</div>
          <div className="flex items-baseline space-x-3">
            <span className="text-3xl font-mono font-bold">{data.length > 0 ? formatNum(nepseIndex.value) : "---"}</span>
            <span className={`text-lg font-mono font-bold ${nepseIndex.change >= 0 ? 'text-[#00ff88]' : 'text-[#ff3366]'}`}>
              {data.length > 0 ? `${nepseIndex.change >= 0 ? '+' : ''}${formatNum(nepseIndex.change)} (${nepseIndex.change >= 0 ? '+' : ''}${formatNum(nepseIndex.percent)}%)` : "0.00 (0.00%)"}
            </span>
          </div>
        </div>
      </div>

      {/* Market Breadth */}
      <div>
        <div className="flex justify-between text-[11px] font-mono mb-1 text-zinc-400">
          <span>Advancing <span className="text-[#00ff88]">{advancing}</span></span>
          <span>Declining <span className="text-[#ff3366]">{declining}</span></span>
        </div>
        <div className="h-2 w-full bg-[#1e1e3a] rounded-full overflow-hidden flex">
          <div className="h-full bg-[#00ff88]" style={{ width: `${advanceRatio}%` }}></div>
          <div className="h-full bg-[#1e1e3a]" style={{ width: `${100 - (advancing + declining > 0 ? (advancing/total)*100 + (declining/total)*100 : 100)}%` }}></div>
          <div className="h-full bg-[#ff3366]" style={{ width: `${total > 0 ? (declining/total)*100 : 40}%` }}></div>
        </div>
      </div>

      {/* Gainers and Losers */}
      <div className="grid grid-cols-2 gap-4 flex-1 mt-2">
        
        {/* Gainers */}
        <div className="flex flex-col">
          <div className="text-[10px] font-mono text-zinc-500 mb-2 tracking-wider">TOP GAINERS</div>
          <div className="flex-1 space-y-1">
            {gainers.map(g => (
              <div key={g.symbol} className="flex justify-between items-center text-xs font-mono border-b border-[#1e1e3a]/50 py-1">
                <span className="text-zinc-200">{g.symbol}</span>
                <span className="text-zinc-400">{formatNum(g.price)}</span>
                <span className="text-[#00ff88] w-[50px] text-right">+{formatNum(g.changePercent)}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Losers */}
        <div className="flex flex-col">
          <div className="text-[10px] font-mono text-zinc-500 mb-2 tracking-wider">TOP LOSERS</div>
          <div className="flex-1 space-y-1">
            {losers.map(l => (
              <div key={l.symbol} className="flex justify-between items-center text-xs font-mono border-b border-[#1e1e3a]/50 py-1">
                <span className="text-zinc-200">{l.symbol}</span>
                <span className="text-zinc-400">{formatNum(l.price)}</span>
                <span className="text-[#ff3366] w-[50px] text-right">{formatNum(l.changePercent)}%</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
