"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  IChartApi,
  Time,
  ColorType,
  LineSeries
} from "lightweight-charts";
import { supabase } from "@/lib/supabase";

const SYMBOLS = ["NABIL", "SCB", "EBL", "NICA", "NTC", "NLIC", "SBI", "GBIME", "HBL", "SHIVM"];

// Mock structures
interface HistoricalPoint {
  time: Time;
  value: number;
}

interface ForecastPoint {
  time: Time;
  forecast: number;
  upper: number;
  lower: number;
  change: number;
  confidence: number; // 0 to 1
}

async function generateData(symbol: string) {
  const { data: dbData, error } = await supabase
    .from('prices')
    .select('timestamp, close')
    .eq('symbol', symbol)
    .order('timestamp', { ascending: false })
    .limit(30);

  const hist: HistoricalPoint[] = [];
  const forecasts: ForecastPoint[] = [];
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);

  if (!error && dbData && dbData.length > 0) {
      // Use real history
      const formatted = dbData.reverse().map(d => ({
          time: (new Date(d.timestamp).getTime() / 1000) as Time,
          value: d.close
      }));
      hist.push(...formatted);
  } else {
      // Fallback history
      let currentPrice = 900;
      if (symbol === "SCB") currentPrice = 610;
      if (symbol === "SHIVM") currentPrice = 540;

      for (let i = 30; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        if (d.getDay() === 5 || d.getDay() === 6) continue;

        const volatility = currentPrice * 0.015;
        currentPrice = currentPrice + (Math.random() - 0.45) * volatility;
        hist.push({ time: (d.getTime() / 1000) as Time, value: currentPrice });
      }
  }

  // Generate 5 days forecast mathematically off the last valid price (real or mock)
  const lastPrice = hist[hist.length - 1].value;
  let forecastPrice = lastPrice;
  let runningConfidence = 0.9;

  for (let i = 1; i <= 5; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    // skip weekends for forecast presentation
    if (d.getDay() === 5) d.setDate(d.getDate() + 2);
    if (d.getDay() === 6) d.setDate(d.getDate() + 1);

    const stepMvmnt = forecastPrice * 0.01;
    forecastPrice = forecastPrice + (Math.random() - 0.4) * stepMvmnt; // slightly bullish
    const variance = forecastPrice * 0.01 * i;

    runningConfidence = Math.max(0.4, runningConfidence - 0.1);

    forecasts.push({
      time: (d.getTime() / 1000) as Time,
      forecast: forecastPrice,
      upper: forecastPrice + variance,
      lower: forecastPrice - variance,
      change: ((forecastPrice - lastPrice) / lastPrice) * 100,
      confidence: runningConfidence
    });
  }

  return { hist, forecasts };
}

export function ForecastPanel() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartApiRef = useRef<IChartApi | null>(null);
  
  const [symbol, setSymbol] = useState("NABIL");
  const [history, setHistory] = useState<HistoricalPoint[]>([]);
  const [forecastList, setForecastList] = useState<ForecastPoint[]>([]);
  const [direction, setDirection] = useState<"UPTREND" | "DOWNTREND">("UPTREND");

  // Fetch / Generate
  useEffect(() => {
    const loadData = async () => {
        const { hist, forecasts } = await generateData(symbol);
        setHistory(hist);
        setForecastList(forecasts);
        
        if (forecasts.length > 0 && hist.length > 0) {
          const firstClass = forecasts[0].forecast > hist[hist.length - 1].value ? "UPTREND" : "DOWNTREND";
          setDirection(firstClass);
        }
    };
    loadData();

    // In a real app we'd fetch this from the 'forecasts' table
    // ... Supabase real-time bindings for forecast_live ...
    const channel = supabase.channel('forecast_live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'forecasts' },
        () => {
          // Dynamic updates logic
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [symbol]);

  // Render Chart
  useEffect(() => {
    if (!chartContainerRef.current || history.length === 0 || forecastList.length === 0) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0f0f1a" },
        textColor: "#7878a0",
      },
      grid: {
        vertLines: { color: "#1e1e3a" },
        horzLines: { color: "#1e1e3a" },
      },
      timeScale: {
        borderColor: "#1e1e3a",
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: "#1e1e3a",
      },
    });

    // Helper to fix duplicate timestamps
    const dedupeAndSort = (data: (HistoricalPoint | ForecastPoint)[]) => {
      return [...data]
        .sort((a, b) => (a.time as number) - (b.time as number))
        .filter((item, i, arr) => i === 0 || item.time !== arr[i - 1].time);
    };

    // 1. Historical Line (gray)
    const histSeries = chart.addSeries(LineSeries, {
      color: "#7878a0",
      lineWidth: 2,
    });
    histSeries.setData(dedupeAndSort(history));

    // To connect hist to forecast seamlessly
    const lastHist = history[history.length - 1];

    // Ensure forecast times are strictly greater than lastHist
    const adjustedForecasts = forecastList.map(f => ({ ...f }));
    adjustedForecasts.forEach((f, idx) => {
        if (f.time <= lastHist.time) {
            f.time = (lastHist.time as number + (idx + 1) * 86400) as Time;
        }
    });

    // 2. Forecast Line (cyan dashed)
    const forecastSeries = chart.addSeries(LineSeries, {
        color: "#00d4ff",
        lineWidth: 2,
        lineStyle: 1, // Dotted/dashed
    });
    forecastSeries.setData(dedupeAndSort([lastHist, ...adjustedForecasts.map(f => ({ time: f.time, value: f.forecast }))]));

    // 3. Confidence Bands
    const upperSeries = chart.addSeries(LineSeries, {
        color: "rgba(0, 212, 255, 0.3)",
        lineWidth: 1,
        lineStyle: 2
    });
    upperSeries.setData(dedupeAndSort([lastHist, ...adjustedForecasts.map(f => ({ time: f.time, value: f.upper }))]));

    const lowerSeries = chart.addSeries(LineSeries, {
        color: "rgba(0, 212, 255, 0.3)",
        lineWidth: 1,
        lineStyle: 2
    });
    lowerSeries.setData(dedupeAndSort([lastHist, ...adjustedForecasts.map(f => ({ time: f.time, value: f.lower }))]));

    chartApiRef.current = chart;
    chart.timeScale().fitContent();

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [history, forecastList]);

  return (
    <div className="flex flex-col h-full space-y-2">
      {/* Top Header Controls */}
      <div className="flex items-center justify-between border-b border-[#1e1e3a] pb-2">
        <select 
          className="bg-[#0a0a0f] border border-[#1e1e3a] text-zinc-200 font-mono text-xs px-2 py-1 outline-none focus:border-cyan-500 rounded"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
        >
          {SYMBOLS.map(sym => (
            <option key={sym} value={sym}>{sym}</option>
          ))}
        </select>

        {/* Direction Badge */}
        <div className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold flex items-center space-x-1.5 ${
          direction === "UPTREND" 
            ? "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30" 
            : "bg-[#ff3366]/10 text-[#ff3366] border-[#ff3366]/30"
        }`}>
          {direction === "UPTREND" ? (
             <span className="text-[#00ff88]">▲ UPTREND</span>
          ) : (
             <span className="text-[#ff3366]">▼ DOWNTREND</span>
          )}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full relative min-h-[140px]" ref={chartContainerRef} style={{ height: '40%' }} />

      {/* Forecast Table */}
      <div className="flex-1 flex flex-col pt-1">
        <div className="grid grid-cols-[1.5fr_1.2fr_1.2fr_1fr] md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-2 text-[9px] text-zinc-500 font-mono tracking-widest uppercase border-b border-[#1e1e3a]/50 mb-1 pb-1">
          <span>Date</span>
          <span className="text-right">Predicted</span>
          <span className="text-right">Change%</span>
          <span className="text-right hidden sm:block">Confidence</span>
          <span className="text-right block sm:hidden">Conf</span>
        </div>
        
        <div className="flex-1 overflow-y-auto space-y-1">
          {forecastList.map((f, i) => (
             <div key={i} className={`grid grid-cols-[1.5fr_1.2fr_1.2fr_1fr] md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-2 items-center text-[11px] font-mono py-1 px-1 border-b border-[#1e1e3a]/30 transition-colors ${i % 2 === 0 ? 'bg-transparent' : 'bg-[#0f0f1a]'}`}>
               {/* Date */}
               <span className="text-zinc-300">
                 {new Date((f.time as number) * 1000).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
               </span>
               
               {/* Predicted */}
               <span className="text-right text-[#00d4ff] font-bold">
                 {f.forecast.toFixed(2)}
               </span>
               
               {/* Change % */}
               <span className={`text-right ${f.change >= 0 ? "text-[#00ff88]" : "text-[#ff3366]"}`}>
                 {f.change >= 0 ? "+" : ""}{f.change.toFixed(2)}%
               </span>
               
               {/* Confidence */}
               <div className="flex items-center justify-end space-x-2">
                 <span className="text-zinc-400 hidden sm:block">{(f.confidence * 100).toFixed(0)}%</span>
                 <div className="w-8 h-1 bg-[#1e1e3a] rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full ${f.confidence > 0.7 ? "bg-[#00ff88]" : f.confidence > 0.4 ? "bg-[#ffaa00]" : "bg-[#ff3366]"}`}
                      style={{ width: `${Math.min(100, f.confidence * 100)}%` }}
                    />
                 </div>
               </div>
             </div>
          ))}
        </div>
      </div>
    </div>
  );
}
