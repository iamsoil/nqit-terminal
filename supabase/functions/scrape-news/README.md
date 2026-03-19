# NQIT Multi-Source News Scraper

A comprehensive Supabase Edge Function that scrapes financial news from 7 Nepali sources, applies Gemini AI for sentiment analysis and impact scoring, and inserts into the NQIT database.

## Overview

- **Runtime:** Deno (Supabase Edge Functions)
- **Schedule:** 10–15 minutes (via Vercel cron or Supabase scheduler)
- **Sources:** 7 Nepali financial/news sites with 12 distinct URLs
- **AI Analysis:** Gemini 1.5 Flash for sentiment & impact scoring
- **Database:** Supabase PostgreSQL (`news` table)
- **Deduplication:** By URL (primary), then title (24-hour window)

## Sources Covered

### 1. **ShareSansar** (5 categories)
- Dividend/Right/Bonus announcements
- Exclusive news
- Proposed dividends
- Latest news
- IPO/FPO news → **Sector:** div idend, macro, ipo, general

### 2. **MeroLagani**
- Announcements → **Sector:** general

### 3. **Bizmandu** (2 categories)
- Market news
- General news → **Sector:** market, macro

### 4. **OnlineKhabar** (2 categories)
- Economy
- Political → **Sector:** macro, political

### 5. **NEPSE**
- Official news and alerts → **Sector:** official

### 6. **The Himalayan Times**
- Business news → **Sector:** macro

### 7. **Kathmandu Post**
- Money/Finance → **Sector:** macro

## Data Model

### Input (Raw Article)
```typescript
{
  title: string;
  url: string;
  source: string;           // e.g., "ShareSansar"
  category: string;         // e.g., "dividend-right-bonus"
  sector: Sector;           // e.g., "dividend"
  published_at?: string;    // ISO format, optional
}
```

### Output (Inserted Record)
```typescript
{
  id: UUID;                 // Auto-generated
  title: string;
  url: string;              // UNIQUE constraint
  source: string;
  category: string;
  sector: string;
  summary: string;          // From Gemini
  sentiment: string;        // "positive" | "negative" | "neutral"
  impact_score: number;     // 1–5 (5 = very high NEPSE impact)
  published_at?: timestamp; // Original publish date
  scraped_at: timestamp;    // NOW()
}
```

## Gemini Integration

Each new article is sent to **Gemini 1.5 Flash** for analysis:

### Prompt Template
```
You are a financial news analyst for Nepal's stock market (NEPSE).

Analyze this news headline and provide sentiment and impact score:

Title: {title}
Source: {source}
Sector: {sector}

Respond ONLY with valid JSON:
{
  "sentiment": "positive" | "negative" | "neutral",
  "impact_score": 1-5 (where 5 is extremely impactful),
  "summary": "1-2 sentence brief analysis"
}
```

### Fallback
If `GEMINI_API_KEY` is missing or API fails, the function uses keyword-based sentiment detection:
- **Positive keywords:** BULLISH, GROWTH, GAIN, RALLY, UP, RISE, SURGE, STRONG, POSITIVE, RECORD, PROFIT, INCREASE
- **Negative keywords:** BEARISH, FALL, DROP, DECLINE, DOWN, LOSS, CRASH, WEAK, NEGATIVE, DECREASE, RECESSION
- **Default impact_score:** 3

## Deduplication Logic

1. **By URL:**
   ```sql
   SELECT id FROM news WHERE url = ? LIMIT 1
   ```

2. **Fallback (by Title – 24h window):**
   ```sql
   SELECT id FROM news 
   WHERE title = ? 
   AND scraped_at > NOW() - INTERVAL '24 hours'
   LIMIT 1
   ```

3. **If duplicate found:** Skip insertion, increment `skipped` counter.

## Database Migration

The schema has been updated in:
```
supabase/migrations/20260318000001_nqit_schema.sql
```

**New/Updated Columns:**
- `title` (text, NOT NULL)
- `url` (text, UNIQUE)
- `category` (text)
- `sector` (text)
- `summary` (text, nullable)
- `sentiment` (text)
- `impact_score` (int, 1–5)
- `published_at` (timestamptz, nullable)
- `scraped_at` (timestamptz, DEFAULT NOW())

**Backward Compatibility:**
- `headline` (maps to `title`)
- `timestamp` (maps to `scraped_at`)
- `companies` (kept as-is)

**Indexes:**
```sql
CREATE INDEX idx_news_url ON news(url);
CREATE INDEX idx_news_source ON news(source);
CREATE INDEX idx_news_sector ON news(sector);
CREATE INDEX idx_news_scraped_at ON news(scraped_at);
CREATE INDEX idx_news_sentiment ON news(sentiment);
```

## Deployment

### 1. Update the database migration
Run in Supabase:
```bash
supabase migration list
supabase db push
```

Or manually run [migration file] in Supabase SQL editor.

### 2. Deploy the Edge Function
```bash
supabase functions deploy scrape-news
```

Or use Supabase CLI:
```bash
supabase functions deploy scrape-news \
  --env GEMINI_API_KEY=your_gemini_api_key
```

### 3. Set environment variables
In Supabase → Edge Functions → scrape-news → Configuration:
```
GEMINI_API_KEY = <your-gemini-api-key>
SUPABASE_URL = <auto-filled>
SUPABASE_SERVICE_ROLE_KEY = <auto-filled>
```

### 4. Schedule the scraper

**Option A: Vercel Cron (if deploying via Vercel)**
Add to `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/scrape-news",
      "schedule": "*/10 * * * *"
    }
  ]
}
```

**Option B: Supabase PgBoss (PostgreSQL)**
```sql
INSERT INTO pgboss.job (name, data, scheduledOn, nextRunOn)
VALUES (
  'scrape-news',
  '{}',
  NOW(),
  NOW() + INTERVAL '10 minutes'
);
```

**Option C: External Service (e.g., Vercel, EasyCron, Zapier)**
```
POST https://your-supabase-url.supabase.co/functions/v1/scrape-news
Authorization: Bearer <ANON_KEY>
```

## Manual Invocation

### Test locally (Deno CLI)
```bash
deno run --allow-net --allow-env supabase/functions/scrape-news/index.ts
```

### Invoke via HTTP POST
```bash
curl -X POST https://your-supabase-url.supabase.co/functions/v1/scrape-news \
  -H "Authorization: Bearer <anon-key>" \
  -H "Content-Type: application/json" \
  -d '{"debug": true}'
```

### Response Example
```json
{
  "total_scraped": 42,
  "total_new": 38,
  "total_duplicates": 4,
  "per_source": {
    "ShareSansar": { "scraped": 15, "inserted": 13, "skipped": 2, "failed": 0 },
    "OnlineKhabar": { "scraped": 8, "inserted": 8, "skipped": 0, "failed": 0 },
    "NEPSE": { "scraped": 5, "inserted": 5, "skipped": 0, "failed": 0 },
    "Bizmandu": { "scraped": 7, "inserted": 7, "skipped": 0, "failed": 0 },
    "MeroLagani": { "scraped": 4, "inserted": 3, "skipped": 1, "failed": 0 },
    "The Himalayan Times": { "scraped": 2, "inserted": 2, "skipped": 0, "failed": 0 },
    "Kathmandu Post": { "scraped": 1, "inserted": 0, "skipped": 1, "failed": 0 }
  },
  "errors": [
    { "source": "Kathmandu Post-money", "error": "Timeout after 15000ms" }
  ],
  "duration_ms": 8234
}
```

## Frontend Integration

### Supabase Query (Read News)
```typescript
// lib/supabase.ts or app/api/news/route.ts

const { data: news, error } = await supabase
  .from('news')
  .select('*')
  .order('scraped_at', { ascending: false })
  .limit(50);

// Filter by sector
const { data: dividendNews } = await supabase
  .from('news')
  .select('*')
  .eq('sector', 'dividend')
  .order('impact_score', { ascending: false })
  .limit(10);

// Filter by sentiment
const { data: positiveNews } = await supabase
  .from('news')
  .select('*')
  .eq('sentiment', 'positive')
  .gte('impact_score', 4)
  .order('scraped_at', { ascending: false });
```

### React Component (Event Filter Example)
```typescript
// app/events/page.tsx

'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function EventsPage() {
  const [news, setNews] = useState([]);
  const [sector, setSector] = useState<string | null>(null);

  useEffect(() => {
    let query = supabase.from('news').select('*');

    if (sector) {
      query = query.eq('sector', sector);
    }

    query
      .order('scraped_at', { ascending: false })
      .limit(100)
      .then(({ data }) => setNews(data || []));

    // Subscribe to real-time updates
    const channel = supabase
      .channel('news-updates')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'news' },
        (payload) => setNews((prev) => [payload.new, ...prev])
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [sector]);

  return (
    <div>
      <h2>Financial News</h2>
      <select onChange={(e) => setSector(e.target.value)}>
        <option value="">All Sectors</option>
        <option value="dividend">Dividend</option>
        <option value="ipo">IPO</option>
        <option value="macro">Macro</option>
        <option value="official">Official</option>
      </select>

      <ul>
        {news.map((item) => (
          <li key={item.id}>
            <h4>{item.title}</h4>
            <p><strong>{item.source}</strong> — {item.sector}</p>
            <p>Sentiment: {item.sentiment} | Impact: {item.impact_score}/5</p>
            <p>{item.summary}</p>
            <a href={item.url} target="_blank">Read more</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

## Monitoring & Logs

### View Function Logs
```bash
supabase functions list
supabase functions logs scrape-news --limit 100
```

### Track Success/Errors
- Successful runs: 200 status + valid JSON response
- Errors: 500 status + error message
- Check `per_source.failed` for individual source failures

### Alerts
Set up Supabase alerts if:
- `total_new` consistently = 0 (potential scraping breakage)
- `errors` contains source failures (HTML structure changed)
- Function execution time > 30 seconds (timeout adjustment needed)

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| `GEMINI_API_KEY not set` | Missing env var | Add GEMINI_API_KEY to Edge Function secrets |
| `Timeout after 15000ms` | Source too slow | Increase timeout in `fetchWithTimeout()` |
| `Error parsing sentiment from Gemini` | JSON format mismatch | Check Gemini API response format |
| `Supabase insert error: unique constraint` | Duplicate URL | Check `isDuplicate()` logic |
| No news articles inserted | Sources changed HTML | Update regex patterns in `sources.ts` |
| High memory usage | Too many articles in memory | Reduce batch size or process in chunks |

## Performance Notes

- **Average runtime:** 8–12 seconds for full 7-source scrape
- **Parallel fetches:** All sources fetched simultaneously (Promise.all)
- **Per-source timeout:** 15 seconds (AbortController)
- **Gemini API calls:** Sequential (1 per new article)
- **Database inserts:** Batched (single `.insert()` call for all new records)

## Security

✅ **No hardcoded secrets** — All API keys via environment variables
✅ **User-Agent rotation** — Mimics browser requests
✅ **Timeout protection** — Prevents hanging requests
✅ **Error isolation** — One source failure doesn't block others
✅ **SQL injection safe** — Supabase parameterized queries

## Future Enhancements

- [ ] Add support for more Nepali financial sources
- [ ] Implement article deduplication by content hash (reduce false negatives)
- [ ] Add NLP entity extraction (companies, sectors mentioned in text)
- [ ] Real-time webhook notifications for high-impact news
- [ ] Caching layer to reduce API calls
- [ ] Multilingual source support (Nepali language processing)

## Support

For issues or questions:
1. Check function logs: `supabase functions logs scrape-news`
2. Verify migration was applied: `supabase db show news`
3. Test Gemini API connectivity
4. Check source URLs haven't changed (browser inspect → dev tools)
