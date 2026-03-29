/**
 * RSS Feed Fetcher
 * Fetches RSS feeds and converts XML to JSON
 * Uses CORS proxy if needed for cross-origin requests
 */

// Free RSS-to-JSON proxy services (fallback if CORS issues)
const RSS_PROXIES = [
  'https://api.rss2json.com/v1/api.json?rss_url=',
  'https://cors-anywhere.herokuapp.com/',
  'https://api.allorigins.win/raw?url='
];

/**
 * Parse XML string to extract RSS items
 * @param {string} xmlString - XML string from RSS feed
 * @returns {Array} - Array of article objects
 */
function parseRSSXML(xmlString) {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
  
  const items = xmlDoc.querySelectorAll('item');
  const articles = [];
  
  items.forEach(item => {
    const title = item.querySelector('title')?.textContent || '';
    const link = item.querySelector('link')?.textContent || '';
    const description = item.querySelector('description')?.textContent || '';
    const pubDate = item.querySelector('pubDate')?.textContent || '';
    
    articles.push({
      title: title.trim(),
      link: link.trim(),
      description: description.trim(),
      pubDate: pubDate.trim()
    });
  });
  
  return articles;
}

/**
 * Fetch RSS feed directly (if CORS allows)
 * @param {string} url - RSS feed URL
 * @returns {Promise<Array>} - Array of articles
 */
async function fetchRSSDirect(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const xmlText = await response.text();
    return parseRSSXML(xmlText);
  } catch (error) {
    console.warn('Direct fetch failed, trying proxy:', error);
    throw error;
  }
}

/**
 * Fetch RSS feed using proxy
 * @param {string} url - RSS feed URL
 * @returns {Promise<Array>} - Array of articles
 */
async function fetchRSSViaProxy(url) {
  // Try first proxy (rss2json)
  try {
    const proxyUrl = RSS_PROXIES[0] + encodeURIComponent(url);
    const response = await fetch(proxyUrl);
    
    if (!response.ok) {
      throw new Error(`Proxy fetch failed! status: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Convert proxy response format to our article format
    if (data.items && Array.isArray(data.items)) {
      return data.items.map(item => ({
        title: item.title || '',
        link: item.link || '',
        description: item.description || item.content || '',
        pubDate: item.pubDate || ''
      }));
    }
    
    return [];
  } catch (error) {
    console.warn('First proxy failed, trying alternative methods:', error);
    
    // Try alternative: allorigins proxy with XML parsing
    try {
      const proxyUrl = RSS_PROXIES[2] + encodeURIComponent(url);
      const response = await fetch(proxyUrl);
      
      if (!response.ok) {
        throw new Error(`Alternative proxy failed! status: ${response.status}`);
      }
      
      const xmlText = await response.text();
      return parseRSSXML(xmlText);
    } catch (altError) {
      console.error('All proxy methods failed:', altError);
      throw altError;
    }
  }
}

/**
 * Fetch RSS feed (tries direct first, falls back to proxy)
 * @param {string} url - RSS feed URL
 * @returns {Promise<Array>} - Array of articles
 */
export async function fetchRSSFeed(url) {
  try {
    // Try direct fetch first
    return await fetchRSSDirect(url);
  } catch (error) {
    // Fall back to proxy
    console.log('Using proxy for RSS feed:', url);
    return await fetchRSSViaProxy(url);
  }
}

/**
 * Fetch all news sources
 * @returns {Promise<Array>} - Combined array of all articles
 */
export async function fetchAllNews() {
  // Multiple RSS sources for better coverage - expanded list
  const sources = [
    'https://news.google.com/rss/search?q=indian+stock+market&hl=en-IN&gl=IN&ceid=IN:en',
    'https://www.moneycontrol.com/rss/markets.xml',
    'https://news.google.com/rss/search?q=india+market+news&hl=en-IN&gl=IN&ceid=IN:en',
    'https://feeds.feedburner.com/moneycontrol/markets',
    'https://news.google.com/rss/search?q=indian+economy&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=india+business+news&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=indian+companies&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=banking+india&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=IT+companies+india&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=pharma+india&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=automobile+india&hl=en-IN&gl=IN&ceid=IN:en',
    'https://news.google.com/rss/search?q=energy+india&hl=en-IN&gl=IN&ceid=IN:en'
  ];
  
  const allArticles = [];
  
  // Fetch from all sources in parallel
  const fetchPromises = sources.map((url, index) => 
    fetchRSSFeed(url).catch(error => {
      console.warn(`Failed to fetch source ${index + 1} (${url}):`, error.message);
      return []; // Return empty array on error
    })
  );
  
  const results = await Promise.all(fetchPromises);
  
  // Combine all articles and remove duplicates based on title
  const seenTitles = new Set();
  results.forEach(articles => {
    articles.forEach(article => {
      const titleKey = article.title.toLowerCase().trim();
      if (titleKey && !seenTitles.has(titleKey)) {
        seenTitles.add(titleKey);
        allArticles.push(article);
      }
    });
  });
  
  console.log(`Total unique articles fetched: ${allArticles.length}`);
  return allArticles;
}

/**
 * Fetch latest news for a specific company (for My Watchlist)
 * @param {string} companyCodeOrName - Company code (e.g. RELIANCE, TCS) or name (e.g. Infosys)
 * @returns {Promise<Array>} - Array of article objects
 */
export async function fetchNewsForCompany(companyCodeOrName) {
  const query = encodeURIComponent(`${companyCodeOrName} stock India`);
  const url = `https://news.google.com/rss/search?q=${query}&hl=en-IN&gl=IN&ceid=IN:en`;
  try {
    const articles = await fetchRSSFeed(url);
    return articles;
  } catch (error) {
    console.warn('Company news fetch failed:', error);
    return [];
  }
}