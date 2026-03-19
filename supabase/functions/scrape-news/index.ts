import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import {
  NewsSource,
  RawArticle,
  Sector,
  GeminiResponse,
  NewsRecord,
  ScraperResult,
  ScraperStats,
} from "./types.ts";
import {
  shareSansar,
  meroLagani,
  bizmandu,
  onlineKhabar,
  nepseOfficial,
  himalayan,
  kathmandu,
} from "./sources.ts";

// ===== CORS HEADERS =====
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

// ===== SOURCES LIST =====
const sources: NewsSource[] = [
  shareSansar,
  meroLagani,
  bizmandu,
  onlineKhabar,
  nepseOfficial,
  himalayan,
  kathmandu,
];

// ===== HELPER FUNCTIONS =====

function createSupabaseClient(req: Request) {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing Supabase credentials");
  }

  return createClient(supabaseUrl, supabaseKey);
}

function extractKeywordSentiment(title: string): "positive" | "negative" | "neutral" {
  const title_lower = title.toLowerCase();

  const positive_keywords = [
    "gain",
    "profit",
    "growth",
    "rise",
    "surge",
    "boost",
    "rally",
    "positive",
    "strong",
    "bullish",
    "opportunity",
    "upside",
  ];
  const negative_keywords = [
    "loss",
    "decline",
    "drop",
    "fall",
    "crash",
    "weak",
    "bearish",
    "negative",
    "risk",
    "downside",
    "slump",
    "crisis",
  ];

  let positive_count = 0;
  let negative_count = 0;

  for (const keyword of positive_keywords) {
    if (title_lower.includes(keyword)) positive_count++;
  }
  for (const keyword of negative_keywords) {
    if (title_lower.includes(keyword)) negative_count++;
  }

  if (positive_count > negative_count) return "positive";
  if (negative_count > positive_count) return "negative";
  return "neutral";
}

async function callGeminiAPI(
  title: string,
  source: string,
  sector: string
): Promise<GeminiResponse> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    console.warn(
      "GEMINI_API_KEY not set, using keyword-based sentiment analysis"
    );
    return {
      sentiment: extractKeywordSentiment(title),
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }

  const prompt = `You are a financial analyst for Nepal's NEPSE stock market.

Analyze this news headline and provide:
- sentiment: positive, negative, or neutral
- impact_score: 1-5 (5 = extremely impactful)
- summary: 1-2 sentences

Title: "${title}"
Source: ${source}
Sector: ${sector}

Respond ONLY with valid JSON (no markdown):
{
  "sentiment": "positive" | "negative" | "neutral",
  "impact_score": 1-5,
  "summary": "brief analysis"
}`;

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 200,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    return {
      sentiment: parsed.sentiment || extractKeywordSentiment(title),
      impact_score: Math.min(5, Math.max(1, parsed.impact_score || 3)),
      summary: parsed.summary || title.substring(0, 150),
    };
  } catch (error) {
    console.error(
      "Gemini API error:",
      error instanceof Error ? error.message : String(error)
    );
    return {
      sentiment: extractKeywordSentiment(title),
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }
}

async function isDuplicate(
  client: ReturnType<typeof createClient>,
  url: string,
  title: string
): Promise<boolean> {
  // Check by URL (most reliable)
  if (url) {
    const { data } = await client
      .from("news")
      .select("id")
      .eq("url", url)
      .limit(1);

    if (data && data.length > 0) {
      return true;
    }
  }

  // Check by title within 24 hours (fallback)
  if (title) {
    const { data } = await client
      .from("news")
      .select("id")
      .eq("title", title)
      .gt("scraped_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .limit(1);

    if (data && data.length > 0) {
      return true;
    }
  }

  return false;
}

async function scrapeAllSources(): Promise<{
  articles: RawArticle[];
  stats: ScraperStats;
  errors: Array<{ source: string; error: string }>;
}> {
  const allArticles: RawArticle[] = [];
  const stats: ScraperStats = {};
  const errors: Array<{ source: string; error: string }> = [];

  // Initialize stats for all sources
  for (const source of sources) {
    stats[source.name] = { scraped: 0, inserted: 0, skipped: 0 };
  }

  // Scrape all sources in parallel
  const scrapePromises = sources.flatMap((source) =>
    source.urls.map(async (urlConfig) => {
      const sourceKey = `${source.name}-${urlConfig.category}`;

      try {
        console.log(`Fetching ${sourceKey}...`);

        const response = await fetch(urlConfig.url, {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
          signal: AbortSignal.timeout(15000),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const html = await response.text();
        const articles = await source.parse(
          html,
          urlConfig.url,
          urlConfig.category,
          urlConfig.sector
        );

        return {
          source: source.name,
          articles,
          error: null,
        };
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(`Error scraping ${sourceKey}: ${errorMsg}`);
        errors.push({ source: sourceKey, error: errorMsg });
        return {
          source: source.name,
          articles: [],
          error: errorMsg,
        };
      }
    })
  );

  const results = await Promise.all(scrapePromises);

  for (const result of results) {
    allArticles.push(...result.articles);
    if (stats[result.source]) {
      stats[result.source].scraped += result.articles.length;
    }
  }

  return { articles: allArticles, stats, errors };
}

// ===== MAIN HANDLER =====

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log("=== NQIT News Scraper Started ===");
    console.log(`Timestamp: ${new Date().toISOString()}`);

    // Scrape all sources
    const { articles: scrapedArticles, stats, errors } = await scrapeAllSources();
    console.log(`Total articles scraped: ${scrapedArticles.length}`);

    if (scrapedArticles.length === 0) {
      console.warn("No articles scraped from any source");
      return new Response(
        JSON.stringify({
          total_scraped: 0,
          total_new: 0,
          total_duplicates: 0,
          per_source: stats,
          errors,
          duration_ms: Date.now() - startTime,
        } as ScraperResult),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // Initialize Supabase
    const supabase = createSupabaseClient(req);

    // Check for duplicates and prepare records
    const newsRecords: NewsRecord[] = [];
    let duplicateCount = 0;

    for (const article of scrapedArticles) {
      const isDup = await isDuplicate(supabase, article.url, article.title);

      if (isDup) {
        duplicateCount++;
        if (stats[article.source]) {
          stats[article.source].skipped++;
        }
        continue;
      }

      // Enrich with Gemini
      const gemini = await callGeminiAPI(
        article.title,
        article.source,
        article.sector
      );

      const record: NewsRecord = {
        title: article.title,
        url: article.url,
        source: article.source,
        category: article.category,
        sector: article.sector,
        summary: gemini.summary,
        sentiment: gemini.sentiment,
        impact_score: gemini.impact_score,
        published_at: article.published_at || null,
        scraped_at: new Date().toISOString(),
      };

      newsRecords.push(record);
    }

    console.log(`New articles to insert: ${newsRecords.length}`);
    console.log(`Duplicates skipped: ${duplicateCount}`);

    // Insert new records
    let insertedCount = 0;
    if (newsRecords.length > 0) {
      const { error } = await supabase.from("news").insert(newsRecords);

      if (error) {
        console.error("Supabase insert error:", error);
        throw error;
      }

      insertedCount = newsRecords.length;

      // Update per-source insert counts
      for (const source in stats) {
        const sourceInserted = newsRecords.filter(
          (r) => r.source === source
        ).length;
        stats[source].inserted = sourceInserted;
      }
    }

    const duration = Date.now() - startTime;

    console.log("=== News Scraper Completed Successfully ===");
    console.log(`Total scraped: ${scrapedArticles.length}`);
    console.log(`Total new: ${insertedCount}`);
    console.log(`Duplicates: ${duplicateCount}`);
    console.log(`Duration: ${duration}ms`);

    return new Response(
      JSON.stringify({
        total_scraped: scrapedArticles.length,
        total_new: insertedCount,
        total_duplicates: duplicateCount,
        per_source: stats,
        errors,
        duration_ms: duration,
      } as ScraperResult),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "Scraper error:",
      error instanceof Error ? error.message : String(error)
    );
    const duration = Date.now() - startTime;

    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
        duration_ms: duration,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
