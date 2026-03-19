import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

interface Article {
  title: string;
  url: string;
  source: string;
  category: string;
  sector: string;
  published_at?: string | null;
}

interface NewsRecord extends Article {
  summary?: string;
  sentiment?: string;
  impact_score?: number;
  scraped_at: string;
}

// ===== GEMINI API CALL =====

async function callGeminiAPI(
  title: string,
  source: string,
  sector: string
): Promise<{ sentiment: string; impact_score: number; summary: string }> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");

  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set, using default sentiment");
    return {
      sentiment: "neutral",
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }

  const prompt = `You are a financial analyst for Nepal's NEPSE stock market.

Analyze this news headline and provide sentiment & impact score:

Title: "${title}"
Source: ${source}
Sector: ${sector}

Respond ONLY with valid JSON (no markdown):
{
  "sentiment": "positive" or "negative" or "neutral",
  "impact_score": 1 to 5 (5 = extremely impactful),
  "summary": "1-2 sentence analysis"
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
      sentiment: parsed.sentiment || "neutral",
      impact_score: Math.min(5, Math.max(1, parsed.impact_score || 3)),
      summary: parsed.summary || title.substring(0, 150),
    };
  } catch (error) {
    console.error("Gemini API error:", error);
    return {
      sentiment: "neutral",
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }
}

// ===== SCRAPER FUNCTIONS =====

async function fetchHTML(url: string, timeout = 10000): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.text();
  } catch (error) {
    clearTimeout(timeoutId);
    throw error;
  }
}

async function scrapeSource(
  url: string,
  source: string,
  category: string,
  sector: string
): Promise<Article[]> {
  try {
    console.log(`Scraping ${source} - ${category}...`);
    const html = await fetchHTML(url);
    const articles: Article[] = [];

    // ===== 1. ShareSansar Latest =====
    if (source === "ShareSansar" && category === "latest") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const blocks = doc.querySelectorAll(".news-block");

      blocks.forEach((block) => {
        const a = block.querySelector("h2 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.sharesansar.com");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: block.querySelector(".news-date")?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 2. ShareSansar Dividend/Right/Bonus =====
    if (source === "ShareSansar" && category === "dividend-right-bonus") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const blocks = doc.querySelectorAll(".news-block");

      blocks.forEach((block) => {
        const a = block.querySelector("h2 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.sharesansar.com");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: block.querySelector(".news-date")?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 3. ShareSansar Exclusive =====
    if (source === "ShareSansar" && category === "exclusive") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const blocks = doc.querySelectorAll(".news-block");

      blocks.forEach((block) => {
        const a = block.querySelector("h2 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.sharesansar.com");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: block.querySelector(".news-date")?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 4. ShareSansar Proposed Dividend =====
    if (source === "ShareSansar" && category === "proposed-dividend") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const blocks = doc.querySelectorAll(".news-block");

      blocks.forEach((block) => {
        const a = block.querySelector("h2 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.sharesansar.com");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: block.querySelector(".news-date")?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 5. ShareSansar IPO/FPO News =====
    if (source === "ShareSansar" && category === "ipo-fpo-news") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const blocks = doc.querySelectorAll(".news-block");

      blocks.forEach((block) => {
        const a = block.querySelector("h2 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.sharesansar.com");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: block.querySelector(".news-date")?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 6. MeroLagani Announcements =====
    if (source === "MeroLagani" && category === "announcements") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const rows = doc.querySelectorAll("#ctl00_ContentPlaceHolder1_AnnouncementList tr");

      rows.forEach((row) => {
        const a = row.querySelector("a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://merolagani.com");
          const dateCell = row.querySelector("td:nth-child(2)") || row.querySelector("td[class*='date']");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateCell?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 7. Bizmandu Market =====
    if (source === "Bizmandu" && category === "market") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const newsBlocks = doc.querySelectorAll(".news-block, .col-md-8 .news-item");

      newsBlocks.forEach((block) => {
        const a = block.querySelector("h2 a, h3 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://bizmandu.com");
          const dateEl = block.querySelector(".date, .post-date, .published");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 8. Bizmandu News =====
    if (source === "Bizmandu" && category === "news") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const newsBlocks = doc.querySelectorAll(".news-block, .col-md-8 .news-item");

      newsBlocks.forEach((block) => {
        const a = block.querySelector("h2 a, h3 a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://bizmandu.com");
          const dateEl = block.querySelector(".date, .post-date, .published");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 9. OnlineKhabar Economy =====
    if (source === "OnlineKhabar" && category === "economy") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const posts = doc.querySelectorAll(".ok-news-post, .post, article");

      posts.forEach((post) => {
        const a = post.querySelector("h2 a, h3 a, a[href*='article']");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://english.onlinekhabar.com");
          const dateEl = post.querySelector(".post-date, .publish-date, time");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 10. OnlineKhabar Political =====
    if (source === "OnlineKhabar" && category === "political") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const posts = doc.querySelectorAll(".ok-news-post, .post, article");

      posts.forEach((post) => {
        const a = post.querySelector("h2 a, h3 a, a[href*='article']");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://english.onlinekhabar.com");
          const dateEl = post.querySelector(".post-date, .publish-date, time");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 11. NEPSE News & Alerts =====
    if (source === "NEPSE" && category === "news-and-alerts") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const rows = doc.querySelectorAll(".news-list table tr, table tbody tr");

      rows.forEach((row) => {
        const a = row.querySelector("a");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://www.nepalstock.com.np");
          const dateCell = row.querySelector("td:nth-child(2), td[class*='date']");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateCell?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 12. Himalayan Times Business =====
    if (source === "The Himalayan Times" && category === "business") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const newsItems = doc.querySelectorAll(".news-block, .col-sm-8 .news-item, article");

      newsItems.forEach((item) => {
        const a = item.querySelector("h3 a, h2 a, a[href*='news']");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://thehimalayantimes.com");
          const dateEl = item.querySelector(".date, .post-date, time, .publish-date");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== 13. Kathmandu Post Money =====
    if (source === "Kathmandu Post" && category === "money") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const articles_el = doc.querySelectorAll(".article-image, .article-title, article, .article-item");

      articles_el.forEach((article_el) => {
        const a = article_el.querySelector("h3 a, h2 a, a[href*='article']");
        if (!a) return;

        const title = a.textContent?.trim() ?? "";
        const href = a.getAttribute("href") ?? "";
        if (!title || !href) return;

        try {
          const url_obj = new URL(href, "https://kathmandupost.com");
          const dateEl = article_el.querySelector(".published-at, .post-date, time, .date");
          articles.push({
            title,
            url: url_obj.toString(),
            source,
            category,
            sector,
            published_at: dateEl?.textContent?.trim() || undefined,
          });
        } catch (e) {
          console.warn(`Invalid URL: ${href}`);
        }
      });

      console.log(`  Found ${articles.length} articles from ${source} - ${category}`);
      return articles;
    }

    // ===== Generic Fallback =====
    // If no specific parser matched, try generic link extraction
    const linkRegex = /<a\s+(?:[^>]*?\s+)?href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
    let match;
    let count = 0;

    while ((match = linkRegex.exec(html)) !== null && count < 10) {
      let href = match[1].trim();
      const text = match[2].trim().replace(/\s+/g, " ");

      if (
        href.includes("javascript:") ||
        href.includes("#") ||
        text.length < 10 ||
        text.length > 200
      ) {
        continue;
      }

      if (href.startsWith("/")) {
        const baseUrl = new URL(url).origin;
        href = `${baseUrl}${href}`;
      }

      if (!href.startsWith("http")) {
        continue;
      }

      articles.push({
        title: text,
        url: href,
        source,
        category,
        sector,
      });

      count++;
    }

    console.log(`  Found ${articles.length} articles from ${source}`);
    return articles;
  } catch (error) {
    console.error(
      `Error scraping ${source}:`,
      error instanceof Error ? error.message : String(error)
    );
    return [];
  }
}

// ===== MAIN HANDLER =====

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log("=== News Scraper Started ===");

    // ===== SCRAPE ALL SOURCES =====

    const sources = [
      // ShareSansar (5 URLs)
      {
        url: "https://www.sharesansar.com/category/dividend-right-bonus",
        source: "ShareSansar",
        category: "dividend-right-bonus",
        sector: "dividend",
      },
      {
        url: "https://www.sharesansar.com/category/exclusive",
        source: "ShareSansar",
        category: "exclusive",
        sector: "macro",
      },
      {
        url: "https://www.sharesansar.com/proposed-dividend",
        source: "ShareSansar",
        category: "proposed-dividend",
        sector: "dividend",
      },
      {
        url: "https://www.sharesansar.com/category/latest",
        source: "ShareSansar",
        category: "latest",
        sector: "general",
      },
      {
        url: "https://www.sharesansar.com/category/ipo-fpo-news",
        source: "ShareSansar",
        category: "ipo-fpo-news",
        sector: "ipo",
      },
      // MeroLagani
      {
        url: "https://merolagani.com/AnnouncementList.aspx",
        source: "MeroLagani",
        category: "announcements",
        sector: "general",
      },
      // Bizmandu (2 URLs)
      {
        url: "https://bizmandu.com/content/category/market.html",
        source: "Bizmandu",
        category: "market",
        sector: "market",
      },
      {
        url: "https://bizmandu.com/content/category/news.html",
        source: "Bizmandu",
        category: "news",
        sector: "macro",
      },
      // OnlineKhabar (2 URLs)
      {
        url: "https://english.onlinekhabar.com/category/economy",
        source: "OnlineKhabar",
        category: "economy",
        sector: "macro",
      },
      {
        url: "https://english.onlinekhabar.com/category/political",
        source: "OnlineKhabar",
        category: "political",
        sector: "political",
      },
      // NEPSE
      {
        url: "https://www.nepalstock.com.np/news-and-alerts",
        source: "NEPSE",
        category: "news-and-alerts",
        sector: "official",
      },
      // The Himalayan Times
      {
        url: "https://thehimalayantimes.com/business",
        source: "The Himalayan Times",
        category: "business",
        sector: "macro",
      },
      // Kathmandu Post
      {
        url: "https://kathmandupost.com/money",
        source: "Kathmandu Post",
        category: "money",
        sector: "macro",
      },
    ];

    // Scrape all sources in parallel
    const allArticles: Article[] = [];
    const perSource: Record<
      string,
      { scraped: number; inserted: number; skipped: number }
    > = {};

    const scrapePromises = sources.map((s) =>
      scrapeSource(s.url, s.source, s.category, s.sector).then((articles) => ({
        source: s.source,
        articles,
      }))
    );

    const results = await Promise.all(scrapePromises);

    for (const result of results) {
      allArticles.push(...result.articles);
      if (!perSource[result.source]) {
        perSource[result.source] = { scraped: 0, inserted: 0, skipped: 0 };
      }
      perSource[result.source].scraped += result.articles.length;
    }

    console.log(`Total articles scraped: ${allArticles.length}`);

    // ===== INITIALIZE SUPABASE =====

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Missing Supabase credentials");
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    // ===== DEDUPLICATION & ENRICHMENT =====

    const recordsToInsert: NewsRecord[] = [];
    let duplicateCount = 0;

    for (const article of allArticles) {
      // Skip if already exists by URL
      const { data: existing } = await supabase
        .from("news")
        .select("id")
        .eq("url", article.url)
        .limit(1);

      if (existing && existing.length > 0) {
        duplicateCount++;
        perSource[article.source].skipped++;
        continue;
      }

      // Enrich with Gemini
      const gemini = await callGeminiAPI(
        article.title,
        article.source,
        article.sector
      );

      const record: NewsRecord = {
        ...article,
        summary: gemini.summary,
        sentiment: gemini.sentiment,
        impact_score: gemini.impact_score,
        scraped_at: new Date().toISOString(),
      };

      recordsToInsert.push(record);
    }

    console.log(`New articles to insert: ${recordsToInsert.length}`);
    console.log(`Duplicates skipped: ${duplicateCount}`);

    // ===== INSERT INTO SUPABASE =====

    if (recordsToInsert.length > 0) {
      const { error } = await supabase
        .from("news")
        .insert(recordsToInsert);

      if (error) {
        console.error("Supabase insert error:", error);
        throw error;
      }

      // Update per-source inserted counts
      for (const record of recordsToInsert) {
        perSource[record.source].inserted++;
      }
    }

    const duration = Date.now() - startTime;

    console.log(`=== News Scraper Completed (${duration}ms) ===`);

    return new Response(
      JSON.stringify({
        total_scraped: allArticles.length,
        total_new: recordsToInsert.length,
        total_inserted: recordsToInsert.length,
        duplicates_skipped: duplicateCount,
        per_source: perSource,
        duration_ms: duration,
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    console.error("Scraper error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString(),
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});

// ===== GEMINI AI INTEGRATION =====

async function callGeminiAPI(
  title: string,
  source: string,
  sector: string
): Promise<GeminiResponse> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    console.warn("GEMINI_API_KEY not set, using fallback sentiment");
    return {
      sentiment: extractKeywordSentiment(title),
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }

  const prompt = `You are a financial news analyst for Nepal's stock market (NEPSE).

Analyze this news headline and provide sentiment and impact score:

Title: ${title}
Source: ${source}
Sector: ${sector}

Respond ONLY with valid JSON (no markdown, no code blocks):
{
  "sentiment": "positive" or "negative" or "neutral",
  "impact_score": 1-5 (where 5 is extremely impactful for NEPSE),
  "summary": "1-2 sentence brief analysis"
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
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            topK: 10,
            topP: 0.95,
            maxOutputTokens: 200,
          },
        }),
      }
    );

    if (!response.ok) {
      console.error(`Gemini API error: ${response.status}`);
      return {
        sentiment: extractKeywordSentiment(title),
        impact_score: 3,
        summary: title.substring(0, 150),
      };
    }

    const data = await response.json();
    const content =
      data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    // Parse JSON from response (may include markdown formatting)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

    return {
      sentiment: parsed.sentiment || extractKeywordSentiment(title),
      impact_score: Math.min(5, Math.max(1, parsed.impact_score || 3)),
      summary: parsed.summary || title.substring(0, 150),
    };
  } catch (error) {
    console.error(`Gemini API error: ${error.message}`);
    return {
      sentiment: extractKeywordSentiment(title),
      impact_score: 3,
      summary: title.substring(0, 150),
    };
  }
}

// ===== DEDUPLICATION LOGIC =====

async function isDuplicate(
  client: ReturnType<typeof createSupabaseClient>,
  url: string,
  title: string
): Promise<boolean> {
  if (url) {
    const { data: byUrl } = await client
      .from("news")
      .select("id")
      .eq("url", url)
      .limit(1);

    if (byUrl && byUrl.length > 0) {
      return true;
    }
  }

  if (title) {
    const { data: byTitle } = await client
      .from("news")
      .select("id")
      .eq("title", title)
      .gt("scraped_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .limit(1);

    if (byTitle && byTitle.length > 0) {
      return true;
    }
  }

  return false;
}

// ===== SCRAPING LOGIC =====

async function fetchWithTimeout(
  url: string,
  timeoutMs: number = 15000
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate",
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.text();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === "AbortError") {
      throw new Error(`Timeout after ${timeoutMs}ms`);
    }
    throw error;
  }
}

async function scrapeAllSources(): Promise<{
  articles: RawArticle[];
  stats: ScraperStats;
  errors: Array<{ source: string; error: string }>;
}> {
  const allArticles: RawArticle[] = [];
  const stats: ScraperStats = {};
  const errors: Array<{ source: string; error: string }> = [];

  // Scrape all sources in parallel
  const sourcePromises = sources
    .flatMap((source) =>
      source.urls.map(async (urlConfig) => {
        const sourceKey = `${source.name}-${urlConfig.category}`;

        try {
          console.log(`Fetching ${sourceKey}...`);
          const html = await fetchWithTimeout(urlConfig.url);
          const articles = await source.parse(
            html,
            urlConfig.url,
            urlConfig.category,
            urlConfig.sector
          );

          return {
            sourceKey,
            source: source.name,
            articles,
            error: null,
          };
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : String(error);
          console.error(`Error scraping ${sourceKey}: ${errorMsg}`);
          errors.push({ source: sourceKey, error: errorMsg });

          return {
            sourceKey,
            source: source.name,
            articles: [],
            error: errorMsg,
          };
        }
      })
    );

  const results = await Promise.all(sourcePromises);

  // Aggregate results
  for (const result of results) {
    if (!stats[result.source]) {
      stats[result.source] = {
        scraped: 0,
        inserted: 0,
        skipped: 0,
        failed: 0,
      };
    }

    stats[result.source].scraped += result.articles.length;

    if (result.error) {
      stats[result.source].failed = (stats[result.source].failed || 0) + 1;
    }

    allArticles.push(...result.articles);
  }

  return { articles: allArticles, stats, errors };
}

// ===== MAIN HANDLER =====

interface RequestBody {
  debug?: boolean;
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const startTime = Date.now();

  try {
    console.log("=== NQIT Multi-Source News Scraper ===");
    console.log(`Started at: ${new Date().toISOString()}`);

    // Parse request body
    let debug = false;
    if (req.method === "POST") {
      try {
        const body = (await req.json()) as RequestBody;
        debug = body.debug || false;
      } catch {
        // Ignore JSON parse errors
      }
    }

    // Scrape all sources
    const { articles: scrapedArticles, stats, errors } = await scrapeAllSources();
    console.log(`Scraped ${scrapedArticles.length} total articles`);

    if (scrapedArticles.length === 0) {
      console.warn("No articles scraped from any source");
      const duration = Date.now() - startTime;
      return new Response(
        JSON.stringify({
          total_scraped: 0,
          total_new: 0,
          total_duplicates: 0,
          per_source: stats,
          errors,
          duration_ms: duration,
        } as ScraperResult),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        }
      );
    }

    // Initialize Supabase client
    const supabase = createSupabaseClient(req);

    // Check for duplicates and prepare records
    const newsRecords: NewsRecord[] = [];
    let duplicateCount = 0;

    for (const article of scrapedArticles) {
      const isDup = await isDuplicate(supabase, article.url, article.title);

      if (isDup) {
        duplicateCount++;
        stats[article.source].skipped = (stats[article.source].skipped || 0) + 1;
        continue;
      }

      // Call Gemini for sentiment and impact
      const geminiResult = await callGeminiAPI(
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
        summary: geminiResult.summary,
        sentiment: geminiResult.sentiment,
        impact_score: geminiResult.impact_score,
        published_at: article.published_at || null,
        scraped_at: new Date().toISOString(),
        // Legacy fields for backward compatibility
        headline: article.title,
        timestamp: new Date().toISOString(),
      };

      newsRecords.push(record);
      if (debug) {
        console.log(`[NEW] ${article.source}: ${article.title} (sentiment: ${geminiResult.sentiment}, impact: ${geminiResult.impact_score})`);
      }
    }

    console.log(`${newsRecords.length} new articles to insert`);
    console.log(`${duplicateCount} duplicates skipped`);

    // Insert new records
    let insertedCount = 0;
    if (newsRecords.length > 0) {
      const { error } = await supabase.from("news").insert(newsRecords);

      if (error) {
        console.error("Supabase insert error:", error);
        throw error;
      }

      insertedCount = newsRecords.length;
      for (const source in stats) {
        stats[source].inserted = newsRecords.filter((r) => r.source === source)
          .length;
      }
    }

    const duration = Date.now() - startTime;

    console.log(`=== SCRAPER COMPLETE ===`);
    console.log(`Total scraped: ${scrapedArticles.length}`);
    console.log(`Total new: ${insertedCount}`);
    console.log(`Total duplicates: ${duplicateCount}`);
    console.log(`Duration: ${duration}ms`);

    const result: ScraperResult = {
      total_scraped: scrapedArticles.length,
      total_new: insertedCount,
      total_duplicates: duplicateCount,
      per_source: stats,
      errors,
      duration_ms: duration,
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Scraper error:", error);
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
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error: any) {
    console.error("Fatal error in scrape-news aggregator:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
});
