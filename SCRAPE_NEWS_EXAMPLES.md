/**
 * Example: Frontend News API Routes & Queries
 * 
 * This file shows how to integrate the news scraper data
 * into your Next.js app with real-time subscriptions.
 */

// ===== File: app/api/news/route.ts =====

import { createRouteHandlerClient } from "@supabase/auth-helpers-nextjs";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const searchParams = request.nextUrl.searchParams;

  // Query parameters
  const sector = searchParams.get("sector"); // Optional filter
  const sentiment = searchParams.get("sentiment"); // "positive" | "negative" | "neutral"
  const impact_min = searchParams.get("impact_min"); // Minimum impact score
  const limit = parseInt(searchParams.get("limit") || "50");
  const offset = parseInt(searchParams.get("offset") || "0");

  // Build query
  let query = supabase
    .from("news")
    .select(
      "id, title, url, source, category, sector, summary, sentiment, impact_score, published_at, scraped_at"
    )
    .order("scraped_at", { ascending: false });

  // Apply filters
  if (sector) {
    query = query.eq("sector", sector);
  }

  if (sentiment) {
    query = query.eq("sentiment", sentiment);
  }

  if (impact_min) {
    query = query.gte("impact_score", parseInt(impact_min));
  }

  // Pagination
  query = query.range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data,
    total: count,
    limit,
    offset,
  });
}

// ===== File: lib/newsQueries.ts =====

import { supabase } from "./supabase";

export type NewsFilters = {
  sector?: string;
  sentiment?: "positive" | "negative" | "neutral";
  impact_min?: number;
  limit?: number;
  offset?: number;
};

/**
 * Fetch all news with optional filters
 */
export async function fetchNews(filters: NewsFilters = {}) {
  const {
    sector,
    sentiment,
    impact_min = 0,
    limit = 50,
    offset = 0,
  } = filters;

  let query = supabase
    .from("news")
    .select(
      "id, title, url, source, category, sector, summary, sentiment, impact_score, published_at, scraped_at"
    )
    .order("scraped_at", { ascending: false });

  if (sector) {
    query = query.eq("sector", sector);
  }

  if (sentiment) {
    query = query.eq("sentiment", sentiment);
  }

  if (impact_min > 0) {
    query = query.gte("impact_score", impact_min);
  }

  query = query.range(offset, offset + limit - 1);

  return query;
}

/**
 * Get trending news (high impact, recent)
 */
export async function getTrendingNews(limit = 10) {
  return supabase
    .from("news")
    .select("*")
    .order("impact_score", { ascending: false })
    .order("scraped_at", { ascending: false })
    .limit(limit);
}

/**
 * Get news by source
 */
export async function getNewsBySource(source: string, limit = 20) {
  return supabase
    .from("news")
    .select("*")
    .eq("source", source)
    .order("scraped_at", { ascending: false })
    .limit(limit);
}

/**
 * Get positive sentiment news (potential bullish signals)
 */
export async function getPositiveNews(limit = 15) {
  return supabase
    .from("news")
    .select("*")
    .eq("sentiment", "positive")
    .order("impact_score", { ascending: false })
    .order("scraped_at", { ascending: false })
    .limit(limit);
}

/**
 * Get negative sentiment news (potential bearish signals)
 */
export async function getNegativeNews(limit = 15) {
  return supabase
    .from("news")
    .select("*")
    .eq("sentiment", "negative")
    .order("impact_score", { ascending: false })
    .order("scraped_at", { ascending: false })
    .limit(limit);
}

/**
 * Get dividend announcements
 */
export async function getDividendNews(limit = 20) {
  return supabase
    .from("news")
    .select("*")
    .eq("sector", "dividend")
    .order("published_at", { ascending: false, nullsLast: true })
    .limit(limit);
}

/**
 * Get IPO/FPO announcements
 */
export async function getIPONews(limit = 10) {
  return supabase
    .from("news")
    .select("*")
    .eq("sector", "ipo")
    .order("published_at", { ascending: false, nullsLast: true })
    .limit(limit);
}

/**
 * Subscribe to real-time news updates
 */
export function subscribeToNews(
  callback: (news: any) => void,
  filters?: { sector?: string; sentiment?: string }
) {
  const channel = supabase
    .channel(`news:updates`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "news",
      },
      (payload) => {
        // Apply client-side filters if needed
        const news = payload.new;
        if (filters?.sector && news.sector !== filters.sector) return;
        if (filters?.sentiment && news.sentiment !== filters.sentiment) return;
        callback(news);
      }
    )
    .subscribe();

  return () => channel.unsubscribe();
}

// ===== File: components/NewsPanel.tsx =====

"use client";

import { useEffect, useState } from "react";
import { fetchNews, subscribeToNews, NewsFilters } from "@/lib/newsQueries";
import { Card } from "@/components/ui/Card";

interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  category: string;
  sector: string;
  summary?: string;
  sentiment: string;
  impact_score: number;
  published_at?: string;
  scraped_at: string;
}

export function NewsPanel({ filters }: { filters?: NewsFilters }) {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Initial load
    const loadNews = async () => {
      const { data, error } = await fetchNews({ ...filters, limit: 20 });
      if (error) {
        console.error("Failed to load news:", error);
      } else {
        setNews(data || []);
      }
      setLoading(false);
    };

    loadNews();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToNews(
      (newArticle) => {
        setNews((prev) => [newArticle, ...prev]);
      },
      {
        sector: filters?.sector,
        sentiment: filters?.sentiment,
      }
    );

    return unsubscribe;
  }, [filters]);

  if (loading) {
    return <div>Loading news...</div>;
  }

  return (
    <div className="space-y-2">
      {news.length === 0 ? (
        <p className="text-gray-400">No news found</p>
      ) : (
        news.map((item) => (
          <Card
            key={item.id}
            className="p-3 border border-gray-700 hover:border-gray-600 cursor-pointer"
          >
            <div className="flex justify-between items-start mb-1">
              <h3 className="font-semibold text-sm flex-1">{item.title}</h3>
              <div className="flex gap-1">
                {/* Sentiment badge */}
                <span
                  className={`px-2 py-1 text-xs rounded ${
                    item.sentiment === "positive"
                      ? "bg-green-900 text-green-200"
                      : item.sentiment === "negative"
                      ? "bg-red-900 text-red-200"
                      : "bg-gray-700 text-gray-300"
                  }`}
                >
                  {item.sentiment}
                </span>

                {/* Impact score badge */}
                <span
                  className={`px-2 py-1 text-xs rounded ${
                    item.impact_score >= 4
                      ? "bg-yellow-900 text-yellow-200"
                      : "bg-gray-700 text-gray-300"
                  }`}
                >
                  Impact: {item.impact_score}/5
                </span>
              </div>
            </div>

            <div className="flex justify-between items-center text-xs text-gray-400 mb-2">
              <span className="font-medium">{item.source}</span>
              <span>{item.sector}</span>
            </div>

            {item.summary && (
              <p className="text-xs text-gray-300 mb-2">{item.summary}</p>
            )}

            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
            >
              Read more →
            </a>
          </Card>
        ))
      )}
    </div>
  );
}

// ===== File: app/news/page.tsx =====

import { NewsPanel } from "@/components/NewsPanel";
import { fetchNews, getTrendingNews, getDividendNews } from "@/lib/newsQueries";

export default async function NewsPage() {
  // Server-side initial data fetch (optional for faster initial load)
  const { data: trending } = await getTrendingNews(5);
  const { data: dividends } = await getDividendNews(10);

  return (
    <div className="space-y-6 p-4">
      <div>
        <h1 className="text-2xl font-bold mb-4">Financial News</h1>
        <p className="text-gray-400">Real-time news from 7 Nepali financial sources</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Trending section */}
        <div className="lg:col-span-2">
          <h2 className="text-lg font-semibold mb-3">Trending Now</h2>
          <NewsPanel filters={{ impact_min: 4, limit: 20 }} />
        </div>

        {/* Dividend announcements sidebar */}
        <div>
          <h2 className="text-lg font-semibold mb-3">Dividend News</h2>
          <NewsPanel filters={{ sector: "dividend", limit: 10 }} />
        </div>
      </div>

      {/* Sentiment breakdown */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-green-900/20 border border-green-700 p-4 rounded">
          <h3 className="font-bold text-green-200 mb-2">Positive</h3>
          <NewsPanel filters={{ sentiment: "positive", limit: 5 }} />
        </div>
        <div className="bg-gray-900/50 border border-gray-700 p-4 rounded">
          <h3 className="font-bold text-gray-200 mb-2">Neutral</h3>
          <NewsPanel filters={{ sentiment: "neutral", limit: 5 }} />
        </div>
        <div className="bg-red-900/20 border border-red-700 p-4 rounded">
          <h3 className="font-bold text-red-200 mb-2">Negative</h3>
          <NewsPanel filters={{ sentiment: "negative", limit: 5 }} />
        </div>
      </div>
    </div>
  );
}
