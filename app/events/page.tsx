'use client';

import { useEffect, useState } from 'react';

interface NewsItem {
  id: string;
  title: string;
  url: string;
  source: string;
  category: string;
  sector: string;
  summary?: string;
  sentiment?: string;
  impact_score?: number;
  scraped_at: string;
}

function formatTime(timestamp: string) {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getSentimentColor(sentiment?: string): string {
  switch (sentiment) {
    case 'positive':
      return 'bg-green-900/40 border-green-700 text-green-200';
    case 'negative':
      return 'bg-red-900/40 border-red-700 text-red-200';
    default:
      return 'bg-gray-800/40 border-gray-700 text-gray-300';
  }
}

function getImpactColor(score?: number): string {
  if (!score) return 'bg-gray-900 text-gray-400';
  if (score >= 4) return 'bg-yellow-900/50 text-yellow-300';
  if (score >= 3) return 'bg-blue-900/50 text-blue-300';
  return 'bg-gray-800/50 text-gray-400';
}

function getSectorColor(sector: string): string {
  const colors: Record<string, string> = {
    dividend: 'bg-purple-900/30 text-purple-300 border-purple-700',
    ipo: 'bg-cyan-900/30 text-cyan-300 border-cyan-700',
    macro: 'bg-indigo-900/30 text-indigo-300 border-indigo-700',
    market: 'bg-amber-900/30 text-amber-300 border-amber-700',
    political: 'bg-orange-900/30 text-orange-300 border-orange-700',
    official: 'bg-teal-900/30 text-teal-300 border-teal-700',
    general: 'bg-gray-700/30 text-gray-300 border-gray-600',
  };
  return colors[sector] || 'bg-gray-700/30 text-gray-300 border-gray-600';
}

export default function EventsPage() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        setLoading(true);

        // Initialize Supabase client only on client side
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL || '',
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
        );

        const { data, error } = await supabase
          .from('news')
          .select(
            'id, title, url, source, category, sector, summary, sentiment, impact_score, scraped_at'
          )
          .order('scraped_at', { ascending: false })
          .limit(100);

        if (error) {
          setError(error.message);
          console.error('Supabase error:', error);
        } else {
          setNews(data || []);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        console.error('Fetch error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchNews();

    // Subscribe to real-time updates
    const setupSubscription = async () => {
      try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL || '',
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
        );

        const channel = supabase
          .channel('news-updates')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'news' },
            (payload) => {
              setNews((prev) => [payload.new as NewsItem, ...prev]);
            }
          )
          .subscribe();

        return () => {
          channel.unsubscribe();
        };
      } catch (err) {
        console.error('Subscription error:', err);
      }
    };

    let unsubscribe: (() => void) | null = null;
    setupSubscription().then((unsub) => {
      unsubscribe = unsub || null;
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return (
    <div className="min-h-screen bg-black p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">
            Financial Events
          </h1>
          <p className="text-gray-400">
            Real-time news and announcements from NEPSE and major sources
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500"></div>
            </div>
            <p className="text-gray-400 mt-4">Loading financial events...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 mb-6">
            <p className="text-red-300">Error loading events: {error}</p>
          </div>
        )}

        {/* Empty State */}
        {!loading && news.length === 0 && !error && (
          <div className="text-center py-12 border border-gray-700 rounded-lg bg-gray-900/30">
            <p className="text-gray-400">No financial events available yet</p>
            <p className="text-gray-500 text-sm mt-2">
              Events will appear here as news is scraped from sources
            </p>
          </div>
        )}

        {/* News Grid */}
        <div className="space-y-3">
          {news.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block group"
            >
              <div className="bg-gray-900/50 border border-gray-700 hover:border-gray-600 rounded-lg p-4 transition-all hover:bg-gray-900 hover:shadow-lg hover:shadow-cyan-500/10">
                {/* Title */}
                <h3 className="text-white font-semibold text-base mb-2 group-hover:text-cyan-300 transition-colors line-clamp-2">
                  {item.title}
                </h3>

                {/* Badges Row 1: Source, Sector, Category */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {/* Source Badge */}
                  <span className="px-2.5 py-1 bg-gray-800 text-gray-300 text-xs font-medium rounded border border-gray-700">
                    {item.source}
                  </span>

                  {/* Sector Badge */}
                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded border ${getSectorColor(
                      item.sector
                    )}`}
                  >
                    {item.sector}
                  </span>

                  {/* Category Badge */}
                  <span className="px-2.5 py-1 bg-gray-800/60 text-gray-400 text-xs rounded">
                    {item.category}
                  </span>
                </div>

                {/* Summary (line-clamped) */}
                {item.summary && (
                  <p className="text-gray-300 text-sm mb-3 line-clamp-2">
                    {item.summary}
                  </p>
                )}

                {/* Badges Row 2: Sentiment, Impact, Time */}
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex gap-2">
                    {/* Sentiment Badge */}
                    {item.sentiment && (
                      <span
                        className={`px-2.5 py-1 rounded border font-medium ${getSentimentColor(
                          item.sentiment
                        )}`}
                      >
                        {item.sentiment.charAt(0).toUpperCase() +
                          item.sentiment.slice(1)}
                      </span>
                    )}

                    {/* Impact Score Badge */}
                    {item.impact_score && (
                      <span
                        className={`px-2.5 py-1 rounded font-bold ${getImpactColor(
                          item.impact_score
                        )}`}
                      >
                        Impact: {item.impact_score}/5
                      </span>
                    )}
                  </div>

                  {/* Time */}
                  <span className="text-gray-500">
                    {formatTime(item.scraped_at)}
                  </span>
                </div>
              </div>
            </a>
          ))}
        </div>

        {/* Footer */}
        {!loading && news.length > 0 && (
          <div className="mt-8 text-center text-gray-500 text-sm">
            Showing {news.length} events (updated in real-time)
          </div>
        )}
      </div>
    </div>
  );
}
