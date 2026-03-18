import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createSupabaseClient } from "../_shared/supabase.ts";
import { corsHeaders } from "../_shared/cors.ts";
import { scrapers, extractTags, computeSentiment } from "./sources.ts";

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    console.log("Starting multi-source news scraper...");
    const records = [];
    const seenUrls = new Set();
    const seenHeadlines = new Set();

    for (const source of scrapers) {
      try {
        console.log(`Scraping source: ${source.name}`);
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 15000);

        const response = await fetch(source.url, {
          signal: controller.signal,
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
            "Accept": "text/html"
          }
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          console.error(`HTTP error for ${source.name}: ${response.status}`);
          continue;
        }

        const html = await response.text();
        let match;
        let sourceCount = 0;
        
        source.itemSelector.lastIndex = 0;

        while ((match = source.itemSelector.exec(html)) !== null && sourceCount < 8) {
          let url = match[1].trim();
          const headline = match[2].trim().replace(/\s+/g, ' ');

          if (url.startsWith('/')) {
            url = source.baseUrl ? `${source.baseUrl}${url}` : url;
          }

          // Strict deduplication by URL and Headline
          if (seenUrls.has(url) || seenHeadlines.has(headline)) continue;

          const sentiment = computeSentiment(headline);
          const tags = extractTags(headline);

          records.push({
            headline,
            source: source.name,
            url,
            timestamp: new Date().toISOString(),
            sentiment,
            companies: tags,
            impact_score: Math.abs(sentiment)
          });

          seenUrls.add(url);
          seenHeadlines.add(headline);
          sourceCount++;
        }
      } catch (e) {
        console.error(`Error processing ${source.name}: ${e.message}`);
      }
    }

    if (records.length === 0) {
      console.warn("No news items found across all sources.");
      return new Response(JSON.stringify({ success: false, message: "No items found" }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      });
    }

    const supabase = createSupabaseClient(req);

    console.log(`Upserting ${records.length} unique news records...`);
    const { error } = await supabase
      .from('news')
      .upsert(records, { onConflict: 'url' });
      
    if (error) {
      console.error("Supabase upsert error:", error);
      throw error;
    }

    return new Response(JSON.stringify({ 
      success: true, 
      count: records.length,
      scraped_at: new Date().toISOString()
    }), {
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
