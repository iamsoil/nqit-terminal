"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/terminal/Header";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type FilterType = "ALL" | "HIGH" | "MEDIUM" | "LOW";

interface Article {
  id: string;
  headline: string;
  url: string;
  source: string;
  timestamp: string;
  sentiment: number;
  impact: number;
}

function getImpactCategory(impact: number): "HIGH" | "MEDIUM" | "LOW" {
  if (impact >= 70) return "HIGH";
  if (impact >= 40) return "MEDIUM";
  return "LOW";
}

function getImpactColor(category: "HIGH" | "MEDIUM" | "LOW"): string {
  switch (category) {
    case "HIGH":
      return "bg-red-500/10 text-red-400 border-red-500/20";
    case "MEDIUM":
      return "bg-yellow-500/10 text-yellow-400 border-yellow-500/20";
    case "LOW":
      return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  }
}

function formatTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const hours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

  if (hours < 1) {
    const minutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    return minutes < 1 ? "just now" : `${minutes}m ago`;
  }
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1d ago" : `${days}d ago`;
}

export default function EventsPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchArticles();
    setupRealtimeSubscription();
  }, []);

  const fetchArticles = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("news")
      .select("*")
      .order("timestamp", { ascending: false })
      .limit(100);

    if (data) {
      setArticles(data as Article[]);
    }
    setLoading(false);
  };

  const setupRealtimeSubscription = async () => {
    const subscription = supabase
      .channel("news-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "news"
        },
        (payload: { new: Article }) => {
          const newArticle = payload.new;
          setArticles((prev) => [newArticle, ...prev]);
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  };

  const filteredArticles = articles.filter((article) => {
    if (filter === "ALL") return true;
    const category = getImpactCategory(article.impact);
    return category === filter;
  });

  return (
    <div className="flex flex-col min-h-screen bg-[#07070b] text-zinc-100">
      <Header />
      <main className="flex-1 p-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-mono font-bold tracking-widest mb-4">EVENTS</h1>

          {/* Filters */}
          <div className="flex gap-2 mb-6 flex-wrap">
            {(["ALL", "HIGH", "MEDIUM", "LOW"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded text-[10px] font-mono tracking-widest transition-colors ${
                  filter === f
                    ? "bg-cyan-500/20 border border-cyan-500/30 text-cyan-400"
                    : "bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Timeline Feed */}
          <div className="space-y-3">
            {loading ? (
              <div className="text-center text-zinc-500 font-mono text-xs py-8">
                <p>Loading events...</p>
              </div>
            ) : filteredArticles.length === 0 ? (
              <div className="text-center text-zinc-500 font-mono text-xs py-8">
                <p>No events found for this filter</p>
              </div>
            ) : (
              filteredArticles.map((article) => {
                const impactCategory = getImpactCategory(article.impact);
                return (
                  <button
                    key={article.id}
                    onClick={() => window.open(article.url, "_blank")}
                    className="w-full text-left bg-[#0f0f1a] border border-[#1e1e3a] rounded p-4 hover:border-[#3a3a5a] transition-colors"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] text-zinc-500 font-mono">{article.source}</span>
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${getImpactColor(
                          impactCategory
                        )}`}
                      >
                        {impactCategory}
                      </span>
                    </div>
                    <h3 className="text-sm text-zinc-100 font-sans leading-snug mb-2">
                      {article.headline}
                    </h3>
                    <p className="text-[10px] text-zinc-500 font-mono">{formatTime(article.timestamp)}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
