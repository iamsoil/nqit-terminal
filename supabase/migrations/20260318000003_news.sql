-- Migration: Create news table for multi-source news intelligence
-- Date: 2026-03-18

CREATE TABLE IF NOT EXISTS public.news (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    url text NOT NULL,
    source text NOT NULL,
    category text NOT NULL,
    sector text NOT NULL,
    summary text,
    sentiment text,
    impact_score int,
    published_at timestamptz,
    scraped_at timestamptz DEFAULT NOW()
);

-- Unique index on URL (prevent duplicates)
CREATE UNIQUE INDEX IF NOT EXISTS news_url_key ON public.news (url);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_news_scraped_at_desc ON public.news (scraped_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_impact_score_desc ON public.news (impact_score DESC);
CREATE INDEX IF NOT EXISTS idx_news_sector ON public.news (sector);
CREATE INDEX IF NOT EXISTS idx_news_source ON public.news (source);
CREATE INDEX IF NOT EXISTS idx_news_sentiment ON public.news (sentiment);

-- Enable Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.news;
