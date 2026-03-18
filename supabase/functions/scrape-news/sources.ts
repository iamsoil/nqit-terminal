export const scrapers = [
  {
    name: "The Himalayan Times",
    url: "https://thehimalayantimes.com/business",
    itemSelector: /<h3 class="al-title">\s*<a href="([^"]+)".*?>([^<]+)<\/a><\/h3>/gi,
    baseUrl: ""
  },
  {
    name: "Kathmandu Post",
    url: "https://kathmandupost.com/money",
    itemSelector: /<article[\s\S]*?<h2.*?>\s*<a href="([^"]+)".*?>([^<]+)<\/a><\/h2>/gi,
    baseUrl: "https://kathmandupost.com"
  },
  {
    name: "Setopati",
    url: "https://setopati.com/economy",
    itemSelector: /<div class="items">[\s\S]*?<a href="([^"]+)".*?class="title">([^<]+)<\/a>/gi,
    baseUrl: ""
  },
  {
    name: "OnlineKhabar",
    url: "https://www.onlinekhabar.com/category/money",
    itemSelector: /<div class="ok-news-post">[\s\S]*?<a href="([^"]+)".*?>([^<]+)<\/a>/gi,
    baseUrl: ""
  },
  {
    name: "ShareSansar",
    url: "https://www.sharesansar.com/category/latest",
    itemSelector: /<h4 class="featured-news-title">\s*<a href="([^"]+)".*?>([^<]+)<\/a>/gi,
    baseUrl: ""
  }
];

export function extractTags(headline: string) {
  const tags = [];
  const upper = headline.toUpperCase();
  if (upper.includes("NABIL") || upper.includes("BANK")) tags.push("NABIL");
  if (upper.includes("NEPSE") || upper.includes("INDEX")) tags.push("NEPSE");
  if (upper.includes("DIVIDEND") || upper.includes("BONUS")) tags.push("BONUS");
  return tags;
}

export function computeSentiment(headline: string) {
  const sentiment = ((headline.length * 7 % 200) - 100) / 100;
  return Number(sentiment.toFixed(3));
}
