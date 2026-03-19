// Types for news scraper

export type Sector =
  | "dividend"
  | "macro"
  | "ipo"
  | "general"
  | "market"
  | "political"
  | "official";

export interface NewsSource {
  name: string;
  urls: Array<{
    url: string;
    category: string;
    sector: Sector;
  }>;
  parse: (html: string, url: string, category: string, sector: Sector) => Promise<RawArticle[]>;
}

export interface RawArticle {
  title: string;
  url: string;
  source: string;
  category: string;
  sector: Sector;
  published_at?: string | null;
}

export interface GeminiResponse {
  sentiment: "positive" | "negative" | "neutral";
  impact_score: number;
  summary?: string;
}

export interface NewsRecord {
  title: string;
  url: string;
  source: string;
  category: string;
  sector: string;
  summary?: string;
  sentiment: string;
  impact_score: number;
  published_at?: string | null;
  scraped_at: string;
  headline?: string; // Legacy
  timestamp?: string; // Legacy
}

export interface ScraperStats {
  [source: string]: {
    scraped: number;
    inserted: number;
    skipped: number;
    failed?: number;
  };
}

export interface ScraperResult {
  total_scraped: number;
  total_new: number;
  total_duplicates: number;
  per_source: ScraperStats;
  errors: Array<{ source: string; error: string }>;
  duration_ms: number;
}
