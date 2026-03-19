import { NewsSource, RawArticle, Sector } from "./types.ts";

// ===== SHARESANSAR =====
const shareSansar: NewsSource = {
  name: "ShareSansar",
  urls: [
    {
      url: "https://www.sharesansar.com/category/dividend-right-bonus",
      category: "dividend-right-bonus",
      sector: "dividend",
    },
    {
      url: "https://www.sharesansar.com/category/exclusive",
      category: "exclusive",
      sector: "macro",
    },
    {
      url: "https://www.sharesansar.com/proposed-dividend",
      category: "proposed-dividend",
      sector: "dividend",
    },
    {
      url: "https://www.sharesansar.com/category/latest",
      category: "latest",
      sector: "general",
    },
    {
      url: "https://www.sharesansar.com/category/ipo-fpo-news",
      category: "ipo-fpo-news",
      sector: "ipo",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <h4 class="..."><a href="/article/...">Title</a></h4>
    const itemRegex = /<h4[^>]*>\s*<a\s+href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://www.sharesansar.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "ShareSansar",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== MEROLAGANI =====
const meroLagani: NewsSource = {
  name: "MeroLagani",
  urls: [
    {
      url: "https://merolagani.com/AnnouncementList.aspx",
      category: "announcements",
      sector: "general",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <tr>...<td>...<a href="...">Title</a></td>
    const itemRegex = /<tr[^>]*>[\s\S]*?<td[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://merolagani.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "MeroLagani",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== BIZMANDU =====
const bizmandu: NewsSource = {
  name: "Bizmandu",
  urls: [
    {
      url: "https://bizmandu.com/content/category/market.html",
      category: "market",
      sector: "market",
    },
    {
      url: "https://bizmandu.com/content/category/news.html",
      category: "news",
      sector: "macro",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <h3><a href="...">Title</a></h3> or similar news item patterns
    const itemRegex = /<h[2-4][^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>\s*<\/h[2-4]>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://bizmandu.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "Bizmandu",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== ONLINEKHABAR =====
const onlineKhabar: NewsSource = {
  name: "OnlineKhabar",
  urls: [
    {
      url: "https://english.onlinekhabar.com/category/economy",
      category: "economy",
      sector: "macro",
    },
    {
      url: "https://english.onlinekhabar.com/category/political",
      category: "political",
      sector: "political",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <span class="ok-item-title"><a href="...">Title</a></span> or <h3><a href="...">Title</a></h3>
    const itemRegex = /<(?:span class="ok-item-title"|h[2-4])[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>\s*<\/(?:span|h[2-4])>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://english.onlinekhabar.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "OnlineKhabar",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== NEPSE =====
const nepse: NewsSource = {
  name: "NEPSE",
  urls: [
    {
      url: "https://www.nepalstock.com.np/news-and-alerts",
      category: "news-and-alerts",
      sector: "official",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // NEPSE often uses: <li><a href="/news/...">Title</a></li>
    const itemRegex = /<li[^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://www.nepalstock.com.np${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "NEPSE",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== THE HIMALAYAN TIMES =====
const himalayan: NewsSource = {
  name: "The Himalayan Times",
  urls: [
    {
      url: "https://thehimalayantimes.com/business",
      category: "business",
      sector: "macro",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <h3 class="al-title"><a href="...">Title</a></h3>
    const itemRegex = /<h[2-4][^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>\s*<\/h[2-4]>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://thehimalayantimes.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "The Himalayan Times",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

// ===== KATHMANDU POST =====
const kathmandu: NewsSource = {
  name: "Kathmandu Post",
  urls: [
    {
      url: "https://kathmandupost.com/money",
      category: "money",
      sector: "macro",
    },
  ],
  parse: async (html: string, url: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    // Match: <h2 class="..."><a href="...">Title</a></h2> (typical for article listings)
    const itemRegex = /<h[2-4][^>]*>\s*<a[^>]*href="([^"]+)"[^>]*>([^<]+)<\/a>\s*<\/h[2-4]>/gi;
    let match;

    while ((match = itemRegex.exec(html)) !== null) {
      let href = match[1].trim();
      const title = match[2].trim();

      if (href.startsWith("/")) {
        href = `https://kathmandupost.com${href}`;
      }

      if (title && href && !href.includes("javascript")) {
        articles.push({
          title,
          url: href,
          source: "Kathmandu Post",
          category,
          sector,
        });
      }

      if (articles.length >= 10) break;
    }

    return articles;
  },
};

export const sources = [
  shareSansar,
  meroLagani,
  bizmandu,
  onlineKhabar,
  nepse,
  himalayan,
  kathmandu,
];

/**
 * Helper to detect sentiment from keywords in text
 */
export function extractKeywordSentiment(text: string): "positive" | "negative" | "neutral" {
  const upper = text.toUpperCase();

  const positiveWords = [
    "BULLISH",
    "GROWTH",
    "GAIN",
    "RALLY",
    "UP",
    "RISE",
    "SURGE",
    "STRONG",
    "POSITIVE",
    "RECORD",
    "PROFIT",
    "INCREASE",
  ];
  const negativeWords = [
    "BEARISH",
    "FALL",
    "DROP",
    "DECLINE",
    "DOWN",
    "LOSS",
    "CRASH",
    "WEAK",
    "NEGATIVE",
    "DECREASE",
    "RECESSION",
  ];

  const positiveCount = positiveWords.filter((w) => upper.includes(w)).length;
  const negativeCount = negativeWords.filter((w) => upper.includes(w)).length;

  if (positiveCount > negativeCount) return "positive";
  if (negativeCount > positiveCount) return "negative";
  return "neutral";
}
