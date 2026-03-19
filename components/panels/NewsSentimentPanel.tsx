"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  category?: string;
  sector?: string;
  summary?: string;
  sentiment?: string;
  impact_score?: number;
  published_at?: string;
  scraped_at: string;
}

interface SentimentScore {
  score: number; // -1 to +1
  confidence: number; // 0 to 1
  label: string; // "positive", "negative", "neutral"
}

// Convert sentiment text to numeric score
function scoreSentiment(sentiment: string | null | undefined): SentimentScore {
  if (!sentiment) {
    return { score: 0, confidence: 0.5, label: "neutral" };
  }

  const normalized = sentiment.toLowerCase().trim();
  
  if (normalized === "positive") {
    return { score: 0.7, confidence: 0.9, label: "positive" };
  } else if (normalized === "negative") {
    return { score: -0.7, confidence: 0.9, label: "negative" };
  } else {
    return { score: 0, confidence: 0.7, label: "neutral" };
  }
}

// Format relative time
function getRelativeTime(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  } catch {
    return "unknown";
  }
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

// Skeleton Loader
function NewsSkeleton() {
  return (
    <div className="p-3 rounded-lg bg-[#11111a] border border-zinc-800 animate-pulse">
      <div className="flex justify-between items-start mb-2">
        <div className="h-4 bg-zinc-700 rounded w-32"></div>
        <div className="h-4 bg-zinc-700 rounded w-12"></div>
      </div>
      <div className="h-5 bg-zinc-700 rounded w-full mb-2"></div>
      <div className="flex gap-2">
        <div className="h-5 bg-zinc-700 rounded w-16"></div>
        <div className="h-5 bg-zinc-700 rounded w-16"></div>
        <div className="h-5 bg-zinc-700 rounded w-16"></div>
      </div>
    </div>
  );
}

export function NewsSentimentPanel() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [last10Scores, setLast10Scores] = useState<number[]>([]);


  useEffect(() => {
    // Fetch news from Supabase
    const fetchNews = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from("news")
          .select("*")
          .order("scraped_at", { ascending: false })
          .limit(50);

        if (fetchError) {
          throw fetchError;
        }

        if (!data || data.length === 0) {
          setNews([]);
          setLast10Scores([]);
          setLoading(false);
          return;
        }

        // Deduplicate by URL
        const seen = new Set<string>();
        const unique: NewsItem[] = [];

        for (const item of data) {
          if (item.url && !seen.has(item.url)) {
            seen.add(item.url);
            unique.push(item);
          } else if (!item.url) {
            // Include items without URL (shouldn't happen but safe)
            unique.push(item);
          }
        }

        setNews(unique.slice(0, 50));

        // Calculate sentiment scores for sparkline
        const scores = unique
          .slice(0, 10)
          .map((item) => scoreSentiment(item.sentiment).score)
          .reverse();
        setLast10Scores(scores);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Failed to fetch news";
        console.error("News fetch error:", errorMsg);
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // Subscribe to real-time updates
    const channel = supabase
      .channel("news_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "news" },
        (payload: { new: NewsItem }) => {
          const newItem = payload.new;
          setNews((prev) => {
            const exists = prev.find((n) => n.url && n.url === newItem.url);
            if (exists) return prev;
            return [newItem, ...prev].slice(0, 50);
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    // Update sparkline data
    const scores = news
      .slice(0, 10)
      .map((item) => scoreSentiment(item.sentiment).score)
      .reverse();
    setLast10Scores(scores);
  }, [news]);

  // Calculate overall sentiment
  const overallScore =
    news.length > 0
      ? news
          .slice(0, 5)
          .reduce((sum, item) => sum + scoreSentiment(item.sentiment).score, 0) / 5
      : 0;

  const sentimentColor = overallScore > 0.2 ? "#00ff88" : overallScore < -0.2 ? "#ff3366" : "#00d4ff";
  const sentimentLabel = overallScore > 0.2 ? "BULLISH" : overallScore < -0.2 ? "BEARISH" : "NEUTRAL";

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

      {/* Header */}
      <div className="flex justify-between items-end border-b border-[#1e1e3a] pb-2">
        <div className="flex flex-col">
          <span className="text-[10px] text-zinc-500 font-mono mb-1 tracking-widest">NEWS & SENTIMENT</span>
          <div className="flex items-center space-x-2">
            <span className="text-xl font-mono font-bold" style={{ color: sentimentColor }}>
              {overallScore > 0 ? "+" : ""}{overallScore.toFixed(2)} {sentimentLabel}
            </span>
            <Sparkline data={last10Scores} />
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-[#1e1e3a] scrollbar-track-transparent">
        {error && (
          <div className="p-3 rounded-lg bg-red-950/20 border border-red-900/50 text-red-400 text-xs font-mono">
            Error: {error}
          </div>
        )}

        {loading && !error ? (
          <>
            <NewsSkeleton />
            <NewsSkeleton />
            <NewsSkeleton />
          </>
        ) : news.length === 0 ? (
          <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs">
            NO RECENT NEWS
          </div>
        ) : (
          news.map((item) => {
            const sentiment = scoreSentiment(item.sentiment);
            const relativeTime = getRelativeTime(item.scraped_at);
            const sentimentColorClass =
              sentiment.score > 0.3
                ? "text-[#00ff88]"
                : sentiment.score < -0.3
                ? "text-[#ff3366]"
                : "text-zinc-400";

            return (
              <div
                key={item.id}
                className="animate-slide-down flex flex-col space-y-1 p-3 rounded-lg bg-[#11111a] border border-zinc-800 hover:border-zinc-700 transition-colors"
              >
                {/* Title and Time */}
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm text-zinc-100 font-sans leading-tight flex-1 line-clamp-2 break-words">
                    {item.title}
                  </h3>
                  <span className="text-xs text-zinc-500 whitespace-nowrap flex-shrink-0">
                    {relativeTime}
                  </span>
                </div>

                {/* Badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  {item.source && (
                    <span className="text-xs font-mono px-2 py-1 rounded border border-zinc-700 bg-zinc-900/50 text-zinc-400 whitespace-nowrap">
                      {item.source}
                    </span>
                  )}
                  {item.category && (
                    <span className="text-xs font-mono px-2 py-1 rounded border border-zinc-700 bg-zinc-900/50 text-zinc-400 whitespace-nowrap">
                      {item.category}
                    </span>
                  )}
                  {item.sector && (
                    <span className="text-xs font-mono px-2 py-1 rounded border border-zinc-700 bg-zinc-900/50 text-zinc-400 whitespace-nowrap">
                      {item.sector}
                    </span>
                  )}
                </div>

                {/* Sentiment and Confidence */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <span className={`text-sm font-mono font-bold ${sentimentColorClass}`}>
                      {sentiment.score > 0 ? "+" : ""}{sentiment.score.toFixed(2)}
                    </span>
                    <span className="text-xs text-zinc-500">
                      conf {(sentiment.confidence * 100).toFixed(0)}%
                    </span>
                  </div>

                  {/* Impact Score */}
                  {item.impact_score && item.impact_score > 0 && (
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-yellow-950/30 border border-yellow-900/50 text-yellow-600">
                      ⚡ {item.impact_score}/5
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
