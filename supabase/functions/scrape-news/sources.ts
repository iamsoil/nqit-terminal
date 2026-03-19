import { NewsSource, RawArticle, Sector } from "./types.ts";

// ===== HELPER: PARSE WITH DOMPARSER =====
function parseHTML(html: string): Document {
  return new DOMParser().parseFromString(html, "text/html");
}

function normalizeURL(href: string, baseURL: string): string {
  if (!href) return "";
  if (href.startsWith("/")) {
    const base = new URL(baseURL);
    return `${base.protocol}//${base.host}${href}`;
  }
  if (href.startsWith("http")) return href;
  return "";
}

function trySelectorsMultiple(
  doc: Document,
  selectors: string[]
): Element[] {
  for (const selector of selectors) {
    try {
      const elements = Array.from(doc.querySelectorAll(selector));
      if (elements.length > 0) {
        console.log(`✓ Selector matched: ${selector} (${elements.length} items)`);
        return elements;
      }
    } catch {
      // Selector failed, try next
    }
  }
  return [];
}

function trySelectorsText(context: Document | Element, selectors: string[]): string {
  for (const selector of selectors) {
    try {
      const el = context.querySelector(selector);
      if (el && el.textContent) {
        return el.textContent.trim();
      }
    } catch {
      // Selector failed, try next
    }
  }
  return "";
}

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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for ShareSansar");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors
      const titleSelectors = [".news-block h2 a", ".news-block .news-title a"];
      const items = trySelectorsMultiple(doc, titleSelectors);

      if (items.length === 0) {
        console.warn("No items parsed for ShareSansar from primary selectors, trying fallback");
        // Fallback selectors
        const fallbackSelectors = ["article h2 a", "article .title a"];
        items.push(...trySelectorsMultiple(doc, fallbackSelectors));
      }

      for (const item of items) {
        const titleEl = item as HTMLAnchorElement;
        const title = titleEl.textContent?.trim() || "";
        let url = titleEl.href || titleEl.getAttribute("href") || "";

        if (!url && titleEl.parentElement?.tagName === "H2") {
          url = titleEl.getAttribute("href") || "";
        }

        url = normalizeURL(url, "https://www.sharesansar.com");

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "ShareSansar",
            category,
            sector,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for ShareSansar");
      }
    } catch (error) {
      console.error("ShareSansar parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for MeroLagani");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selector for announcement rows
      const rowSelectors = ["#ctl00_ContentPlaceHolder1_AnnouncementList tr"];
      let rows = trySelectorsMultiple(doc, rowSelectors);

      if (rows.length === 0) {
        console.warn("No rows found for MeroLagani, trying table tr");
        rows = trySelectorsMultiple(doc, ["table tr"]);
      }

      for (const row of rows) {
        // Find title link in this row
        const titleLink = row.querySelector("td a") as HTMLAnchorElement;
        if (!titleLink) continue;

        const title = titleLink.textContent?.trim() || "";
        let url = titleLink.href || titleLink.getAttribute("href") || "";
        url = normalizeURL(url, "https://merolagani.com");

        // Try to get date from columns
        const cells = Array.from(row.querySelectorAll("td"));
        let published_at: string | undefined;
        if (cells.length >= 3) {
          const dateText = cells[2]?.textContent?.trim() || cells[3]?.textContent?.trim();
          if (dateText) published_at = dateText;
        }

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "MeroLagani",
            category,
            sector,
            published_at,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for MeroLagani");
      }
    } catch (error) {
      console.error("MeroLagani parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for Bizmandu");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors
      const itemSelectors = [
        ".news-list .news-item",
        ".col-md-8 .news-block",
        "article",
      ];
      const items = trySelectorsMultiple(doc, itemSelectors);

      for (const item of items) {
        // Find title link in this item
        const titleSelectors = ["h2 a", "h3 a"];
        let titleEl: Element | null = null;

        for (const selector of titleSelectors) {
          titleEl = item.querySelector(selector);
          if (titleEl) break;
        }

        if (!titleEl) continue;

        const title = titleEl.textContent?.trim() || "";
        let url = (titleEl as HTMLAnchorElement).href || titleEl.getAttribute("href") || "";
        url = normalizeURL(url, "https://bizmandu.com");

        // Try to get date
        const dateSelectors = [".date", ".post-date", "time"];
        const published_at = trySelectorsText(item, dateSelectors);

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "Bizmandu",
            category,
            sector,
            published_at: published_at || undefined,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for Bizmandu");
      }
    } catch (error) {
      console.error("Bizmandu parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for OnlineKhabar");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors
      const itemSelectors = [
        ".ok-news-post",
        ".post",
        "article",
      ];
      const items = trySelectorsMultiple(doc, itemSelectors);

      for (const item of items) {
        // Find title link in this item
        const titleSelectors = ["h2 a", "h3 a"];
        let titleEl: Element | null = null;

        for (const selector of titleSelectors) {
          titleEl = item.querySelector(selector);
          if (titleEl) break;
        }

        if (!titleEl) continue;

        const title = titleEl.textContent?.trim() || "";
        let url = (titleEl as HTMLAnchorElement).href || titleEl.getAttribute("href") || "";
        url = normalizeURL(url, "https://english.onlinekhabar.com");

        // Try to get date
        const dateSelectors = [".post-date", "time"];
        const published_at = trySelectorsText(item, dateSelectors);

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "OnlineKhabar",
            category,
            sector,
            published_at: published_at || undefined,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for OnlineKhabar");
      }
    } catch (error) {
      console.error("OnlineKhabar parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for NEPSE");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors for rows
      const rowSelectors = [".news-list table tr"];
      let rows = trySelectorsMultiple(doc, rowSelectors);

      if (rows.length === 0) {
        console.warn("No rows found for NEPSE, trying all tr");
        rows = trySelectorsMultiple(doc, ["table tr"]);
      }

      for (const row of rows) {
        // Find title link in this row
        const titleLink = row.querySelector("td a") as HTMLAnchorElement;
        if (!titleLink) continue;

        const title = titleLink.textContent?.trim() || "";
        let url = titleLink.href || titleLink.getAttribute("href") || "";
        url = normalizeURL(url, "https://www.nepalstock.com.np");

        // Try to get date from columns
        const cells = Array.from(row.querySelectorAll("td"));
        let published_at: string | undefined;
        if (cells.length >= 2) {
          const dateText = cells[1]?.textContent?.trim() || cells[2]?.textContent?.trim();
          if (dateText) published_at = dateText;
        }

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "NEPSE",
            category,
            sector,
            published_at,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for NEPSE");
      }
    } catch (error) {
      console.error("NEPSE parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for The Himalayan Times");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors
      const itemSelectors = [
        ".news-block",
        ".col-sm-8 .news-item",
        "article",
      ];
      const items = trySelectorsMultiple(doc, itemSelectors);

      for (const item of items) {
        // Find title link in this item
        const titleSelectors = ["h3 a", "h2 a"];
        let titleEl: Element | null = null;

        for (const selector of titleSelectors) {
          titleEl = item.querySelector(selector);
          if (titleEl) break;
        }

        if (!titleEl) continue;

        const title = titleEl.textContent?.trim() || "";
        let url = (titleEl as HTMLAnchorElement).href || titleEl.getAttribute("href") || "";
        url = normalizeURL(url, "https://thehimalayantimes.com");

        // Try to get date
        const dateSelectors = [".date", "time"];
        const published_at = trySelectorsText(item, dateSelectors);

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "The Himalayan Times",
            category,
            sector,
            published_at: published_at || undefined,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for The Himalayan Times");
      }
    } catch (error) {
      console.error("The Himalayan Times parse error:", error instanceof Error ? error.message : String(error));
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
  parse: async (html: string, pageURL: string, category: string, sector: Sector): Promise<RawArticle[]> => {
    const articles: RawArticle[] = [];
    if (!html || html.length === 0) {
      console.error("Empty HTML for Kathmandu Post");
      return articles;
    }

    try {
      const doc = parseHTML(html);

      // Primary selectors
      const itemSelectors = [
        ".article-image",
        ".article-title",
        "article",
      ];
      const items = trySelectorsMultiple(doc, itemSelectors);

      for (const item of items) {
        // Find title link in this item
        const titleSelectors = ["h3 a", "h2 a"];
        let titleEl: Element | null = null;

        for (const selector of titleSelectors) {
          titleEl = item.querySelector(selector);
          if (titleEl) break;
        }

        if (!titleEl) continue;

        const title = titleEl.textContent?.trim() || "";
        let url = (titleEl as HTMLAnchorElement).href || titleEl.getAttribute("href") || "";
        url = normalizeURL(url, "https://kathmandupost.com");

        // Try to get date
        const dateSelectors = [".published-at", "time"];
        const published_at = trySelectorsText(item, dateSelectors);

        if (title && url && !url.includes("javascript")) {
          articles.push({
            title,
            url,
            source: "Kathmandu Post",
            category,
            sector,
            published_at: published_at || undefined,
          });
        }

        if (articles.length >= 15) break;
      }

      if (articles.length === 0) {
        console.warn("No items parsed for Kathmandu Post");
      }
    } catch (error) {
      console.error("Kathmandu Post parse error:", error instanceof Error ? error.message : String(error));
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
