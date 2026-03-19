"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface NewsItem {
  id: string;
  headline: string;
  source: string;
  url: string;
  timestamp: string;
  sentiment: number;
  companies: string[];
  impact_score: number;
}



// SVG Sparkline Component
function Sparkline({ data }: { data: number[] }) {
  if (data.length === 0) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, -1);
  const range = max - min || 1;
  const height = 24;
  const width = 100;
  
  const points = data.map((d, i) => {
    const x = (i / (Math.max(data.length - 1, 1))) * width;
    const y = height - ((d - min) / range) * height;
    return `${x},${y}`;
  }).join(" ");

  const latest = data[data.length - 1] || 0;
  const color = latest > 0 ? "#00ff88" : latest < 0 ? "#ff3366" : "#7878a0";

  return (
    <svg width={width} height={height} className="overflow-visible ml-2">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        points={points}
      />
      {data.length > 0 && (
         <circle
           cx={width}
           cy={height - ((latest - min) / range) * height}
           r="2.5"
           fill={color}
         />
      )}
    </svg>
  );
}

export function NewsSentimentPanel() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [last10Sentiments, setLast10Sentiments] = useState<number[]>([]);

  useEffect(() => {
    // Initial fetch from DB
    const fetchNews = async () => {
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(20);
        
      if (!error && data && data.length > 0) {
        setNews(data);
      }
    };
    fetchNews();

    // Subscribe to realtime
    const channel = supabase.channel('news_live')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'news' },
        (payload: { new: NewsItem }) => {
          const newItem = payload.new;
          // Prepend and animate
          setNews(prev => {
            const exists = prev.find(n => n.id === newItem.id);
            if (exists) return prev;
            return [newItem, ...prev].slice(0, 50); // Keep last 50
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    // Calculate last 10 sentiments
    const recent = news.slice(0, 10).map(n => n.sentiment).reverse();
    setLast10Sentiments(recent);
  }, [news]);

  const overallSentiment = news.length > 0 ? news.slice(0, 5).reduce((acc, n) => acc + n.sentiment, 0) / 5 : 0;
  const sentimentColor = overallSentiment > 0.1 ? "#00ff88" : overallSentiment < -0.1 ? "#ff3366" : "#00d4ff";
  const sentimentLabel = overallSentiment > 0.1 ? "BULLISH" : overallSentiment < -0.1 ? "BEARISH" : "NEUTRAL";

  return (
    <div className="flex flex-col h-full space-y-3">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideDownIn {
          0% { opacity: 0; transform: translateY(-10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down {
          animation: slideDownIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />

      {/* Top Header / Overall Sentiment */}
      <div className="flex justify-between items-end border-b border-[#1e1e3a] pb-2">
        <div className="flex flex-col">
          <span className="text-[10px] text-zinc-500 font-mono mb-1 tracking-widest">MARKET SENTIMENT</span>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-mono font-bold" style={{ color: sentimentColor }}>
              {overallSentiment > 0 ? "+" : ""}{overallSentiment.toFixed(2)} {sentimentLabel}
            </span>
            <Sparkline data={last10Sentiments} />
          </div>
        </div>
      </div>

      {/* News Feed */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-[#1e1e3a] scrollbar-track-transparent">
        {news.map((item) => (
          <div key={item.id} className="animate-slide-down flex flex-col bg-[#0a0a0f] p-3 border border-[#1e1e3a]/50 rounded group hover:border-[#3a3a5a] transition-colors">
            {/* Header info */}
            <div className="flex justify-between items-start mb-1.5">
              <span className="text-xs text-zinc-500 font-mono">
                {item.source} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
              
              {/* Badges / Impact */}
              <div className="flex items-center space-x-2">
                {item.impact_score > 0.5 && (
                  <span className="flex items-center text-[10px] text-zinc-400 font-mono bg-zinc-900 px-1.5 py-0.5 rounded border border-zinc-800">
                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 mr-1 animate-pulse"></span>
                    {item.impact_score.toFixed(1)}
                  </span>
                )}
                <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                  item.sentiment > 0.1 ? "bg-[#00ff88]/10 text-[#00ff88] border-[#00ff88]/30" :
                  item.sentiment < -0.1 ? "bg-[#ff3366]/10 text-[#ff3366] border-[#ff3366]/30" :
                  "bg-zinc-800 text-zinc-400 border-zinc-600"
                }`}>
                  {item.sentiment > 0 ? "+" : ""}{item.sentiment.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Headline */}
            <h3 className="text-sm text-zinc-100 font-sans leading-snug line-clamp-2 pr-4">{item.headline}</h3>

            {/* Footer row (Tags & Scale) */}
            <div className="flex justify-between items-center mt-2.5">
              <div className="flex space-x-1.5 flex-wrap">
                {item.companies?.map(symbol => (
                  <span key={symbol} className="text-[9px] font-mono text-[#00d4ff] bg-[#00d4ff]/10 border border-[#00d4ff]/20 px-1 py-0.5 rounded">
                    [{symbol}]
                  </span>
                ))}
              </div>
              
              {/* Sentiment Bar Indicator */}
              <div className="w-16 h-1 bg-gradient-to-r from-[#ff3366] via-zinc-700 to-[#00ff88] rounded-full relative ml-2">
                <div 
                  className="absolute top-[-3px] w-1.5 h-2.5 bg-zinc-300 rounded-sm shadow-sm"
                  style={{ left: `${((item.sentiment + 1) / 2) * 100}%`, transform: 'translateX(-50%)' }}
                />
              </div>
            </div>
          </div>
        ))}
        {news.length === 0 && (
          <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs">
            NO NEWS DATA
          </div>
        )}
      </div>
    </div>
  );
}
