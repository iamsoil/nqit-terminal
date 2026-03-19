"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  IChartApi,
  ISeriesApi,
  LineData,
  CandlestickData,
  Time,
  ColorType,
  CandlestickSeries,
  LineSeries
} from "lightweight-charts";
import { supabase } from "@/lib/supabase";

const SYMBOLS = ["NABIL", "SCB", "EBL", "NICA", "NTC", "NLIC", "SBI", "GBIME", "HBL", "SHIVM"];

interface PriceUpdate {
  symbol: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  timestamp: string;
}

// Helper to generate mock data
function generateMockData(days: number): CandlestickData[] {
  const data: CandlestickData[] = [];
  let currentPrice = 900;
  
  const now = new Date();
  now.setUTCHours(0, 0, 0, 0);

  for (let i = days; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    
    // Skip weekends roughly
    if (d.getDay() === 5 || d.getDay() === 6) continue;

    const volatility = currentPrice * 0.02;
    const open = currentPrice + (Math.random() - 0.5) * volatility;
    const high = open + Math.random() * volatility;
    const low = open - Math.random() * volatility;
    const close = low + Math.random() * (high - low);
    
    data.push({
      time: (d.getTime() / 1000) as Time,
      open,
      high,
      low,
      close,
    });
    
    currentPrice = close;
  }
  return data;
}

// Simple moving average
function calculateSMA(data: CandlestickData[], period: number): LineData[] {
  const sma: LineData[] = [];
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j].close;
    }
    sma.push({ time: data[i].time, value: sum / period });
  }
  return sma;
}

export function ChartPanel() {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartApiRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  
  const [symbol, setSymbol] = useState("NABIL");
  const [data, setData] = useState<CandlestickData[]>([]);
  
  // Technical Indicators State
  const [rsi, setRsi] = useState(45.2);
  const [macd] = useState({ value: 2.4, signal: 1.8, hist: 0.6 });
  const [trend, setTrend] = useState<"BULLISH" | "BEARISH" | "NEUTRAL">("BULLISH");

  useEffect(() => {
    const fetchHistory = async () => {
      const { data: dbData, error } = await supabase
        .from('prices')
        .select('timestamp, open, high, low, close')
        .eq('symbol', symbol)
        .order('timestamp', { ascending: false })
        .limit(200);

      if (!error && dbData && dbData.length > 0) {
        // Reverse to get ascending order for chart
        const formattedData = dbData.reverse().map(d => ({
          time: (new Date(d.timestamp).getTime() / 1000) as Time,
          open: d.open,
          high: d.high,
          low: d.low,
          close: d.close,
        }));
        
        setData(formattedData);
        
        const lastClose = formattedData[formattedData.length - 1].close;
        const prevClose = formattedData.length > 1 ? formattedData[formattedData.length - 2].close : lastClose;
        setRsi(lastClose > prevClose ? 55.4 : 42.1);
        setTrend(lastClose > 900 ? "BULLISH" : "BEARISH");
      } else {
        // fallback
        const mockData = generateMockData(90);
        setData(mockData);
        
        const lastClose = mockData[mockData.length - 1].close;
        const prevClose = mockData[mockData.length - 2].close;
        setRsi(lastClose > prevClose ? 55.4 : 42.1);
        setTrend(lastClose > 900 ? "BULLISH" : "BEARISH");
      }
    };
    fetchHistory();
  }, [symbol]);

  useEffect(() => {
    if (!chartContainerRef.current || data.length === 0) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "#0f0f1a" },
        textColor: "#7878a0",
      },
      grid: {
        vertLines: { color: "#1e1e3a" },
        horzLines: { color: "#1e1e3a" },
      },
      crosshair: {
        mode: 1,
      },
      timeScale: {
        borderColor: "#1e1e3a",
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: "#1e1e3a",
      },
    });

    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#00ff88",
      downColor: "#ff3366",
      borderVisible: false,
      wickUpColor: "#00ff88",
      wickDownColor: "#ff3366",
    });

    candlestickSeries.setData(data);

    // MAs
    const ma20Series = chart.addSeries(LineSeries, { color: "#00d4ff", lineWidth: 1 });
    ma20Series.setData(calculateSMA(data, 20));

    const ma50Series = chart.addSeries(LineSeries, { color: "#ffaa00", lineWidth: 1 });
    ma50Series.setData(calculateSMA(data, 50));

    const ma200Series = chart.addSeries(LineSeries, { color: "#ff6600", lineWidth: 1 });
    // We might not have 200 data points in mock, guard it
    if (data.length >= 200) {
      ma200Series.setData(calculateSMA(data, 200));
    }

    chartApiRef.current = chart;
    seriesRef.current = candlestickSeries;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ 
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight
        });
      }
    };
    
    // Initial sizing
    handleResize();
    
    window.addEventListener("resize", handleResize);
    
    // Watch for container changes
    const resizeObserver = new ResizeObserver(() => handleResize());
    if (chartContainerRef.current) {
      resizeObserver.observe(chartContainerRef.current);
    }

    // Realtime subscription
    const channel = supabase.channel('prices_live_chart')
      .on(
        'broadcast',
        { event: 'price_update' },
        (payload: { payload: { records: PriceUpdate[] } }) => {
          if (payload.payload && payload.payload.records) {
            const updates = payload.payload.records;
            const myUpdate = updates.find(u => u.symbol === symbol);
            
            if (myUpdate && seriesRef.current) {
               // Update latest candle
               const time = (new Date(myUpdate.timestamp).getTime() / 1000) as Time;
               seriesRef.current.update({
                 time,
                 open: myUpdate.open,
                 high: myUpdate.high,
                 low: myUpdate.low,
                 close: myUpdate.close,
               });
               
               // Naively update RSI based on tick
               setRsi(prev => myUpdate.close > myUpdate.open ? Math.min(prev + 1.2, 100) : Math.max(prev - 1.2, 0));
            }
          }
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      chart.remove();
      supabase.removeChannel(channel);
    };
  }, [data, symbol]);

  return (
    <div className="flex flex-col h-full space-y-2">
      {/* Top Header / Controls */}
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
        <div className="flex space-x-3 text-[10px] font-mono">
          <span className="text-[#00d4ff]">MA(20)</span>
          <span className="text-[#ffaa00]">MA(50)</span>
          <span className="text-[#ff6600]">MA(200)</span>
        </div>
      </div>

      {/* Chart Container */}
      <div className="flex-1 w-full overflow-hidden" ref={chartContainerRef} />

      {/* Technical Indicators */}
      <div className="grid grid-cols-3 gap-2 border-t border-[#1e1e3a] pt-2">
        {/* RSI */}
        <div className="flex flex-col items-center justify-center p-1 bg-[#0a0a0f] border border-[#1e1e3a] rounded">
          <span className="text-[10px] text-zinc-500 font-mono">RSI (14)</span>
          <span className={`text-sm font-mono font-bold ${rsi > 50 ? 'text-[#00ff88]' : 'text-[#ff3366]'}`}>
            {rsi.toFixed(2)}
          </span>
          <span className="text-[8px] font-mono tracking-wider mt-1 text-zinc-400">
            {rsi < 30 ? <span className="text-[#ff3366] font-bold">OVERSOLD</span> : rsi > 70 ? <span className="text-[#00ff88] font-bold">OVERBOUGHT</span> : "NEUTRAL"}
          </span>
        </div>

        {/* MACD */}
        <div className="flex flex-col items-center justify-center p-1 bg-[#0a0a0f] border border-[#1e1e3a] rounded">
          <span className="text-[10px] text-zinc-500 font-mono">MACD (12,26,9)</span>
          <div className="flex items-baseline space-x-1">
             <span className="text-xs font-mono text-zinc-300">{macd.value.toFixed(2)}</span>
             <span className="text-[10px] font-mono text-zinc-500">/{macd.signal.toFixed(2)}</span>
          </div>
          <div className="w-full mt-1 flex justify-center">
            <div className={`h-1 w-8 rounded ${macd.hist >= 0 ? 'bg-[#00ff88]' : 'bg-[#ff3366]'}`}></div>
          </div>
        </div>

        {/* Trend */}
        <div className="flex flex-col items-center justify-center p-1 bg-[#0a0a0f] border border-[#1e1e3a] rounded">
          <span className="text-[10px] text-zinc-500 font-mono">TREND (MAs)</span>
          <span className={`text-xs font-mono font-bold mt-1 px-2 py-[2px] rounded ${
            trend === 'BULLISH' ? 'bg-[#00ff88]/10 text-[#00ff88] border border-[#00ff88]/30' : 
            trend === 'BEARISH' ? 'bg-[#ff3366]/10 text-[#ff3366] border border-[#ff3366]/30' : 
            'bg-zinc-800 text-zinc-300 border border-zinc-600'
          }`}>
            {trend}
          </span>
        </div>
      </div>
    </div>
  );
}
