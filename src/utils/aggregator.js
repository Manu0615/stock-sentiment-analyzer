/**
 * Sector Sentiment Aggregator
 * Aggregates articles by sector and calculates sentiment summaries
 */

import { analyzeSentiment } from './sentimentEngine';

/**
 * Extract meaningful keywords from text (excluding common words)
 * @param {string} text - Text to extract keywords from
 * @returns {Array} - Array of keywords
 */
function extractKeywords(text) {
  const commonWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'have', 'has', 'had',
    'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must',
    'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they',
    'what', 'which', 'who', 'when', 'where', 'why', 'how', 'can', 'about', 'into',
    'through', 'during', 'including', 'against', 'among', 'throughout', 'despite',
    'towards', 'upon', 'concerning', 'to', 'of', 'in', 'for', 'on', 'with', 'at',
    'by', 'from', 'up', 'about', 'into', 'through', 'during', 'including', 'against'
  ]);
  
  const words = text.toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 3 && !commonWords.has(word));
  
  return words;
}

/**
 * Get top N keywords from array of texts
 * @param {Array<string>} texts - Array of text strings
 * @param {number} topN - Number of top keywords to return
 * @returns {Array<string>} - Top keywords
 */
function getTopKeywords(texts, topN = 2) {
  const keywordCounts = {};
  
  texts.forEach(text => {
    const keywords = extractKeywords(text);
    keywords.forEach(keyword => {
      keywordCounts[keyword] = (keywordCounts[keyword] || 0) + 1;
    });
  });
  
  // Sort by frequency and get top N
  const sorted = Object.entries(keywordCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([keyword]) => keyword);
  
  return sorted;
}

/**
 * Generate short reason phrase from keywords and sentiment
 * @param {Array<string>} keywords - Top keywords
 * @param {string} sentiment - Sentiment (positive/negative/neutral)
 * @returns {string} - Short reason phrase (max 10 words)
 */
function generateReasonPhrase(keywords, sentiment) {
  if (keywords.length === 0) {
    return sentiment === 'positive' ? 'positive developments' :
           sentiment === 'negative' ? 'negative developments' : 'mixed signals';
  }
  
  // Capitalize first letter of each keyword
  const capitalized = keywords.map(k => k.charAt(0).toUpperCase() + k.slice(1));
  
  // Create phrase (max 10 words)
  let phrase = capitalized.join(', ');
  
  if (phrase.length > 50) {
    phrase = capitalized.slice(0, 1).join(', ');
  }
  
  return phrase;
}

/**
 * Aggregate articles by sector and calculate sentiment
 * @param {Array} articles - Array of article objects with sector classification
 * @returns {Object} - Aggregated sector data
 */
export function aggregateBySector(articles) {
  const sectorData = {};
  
  // Initialize sectors
  articles.forEach(article => {
    if (article.sector && !sectorData[article.sector]) {
      sectorData[article.sector] = {
        articles: [],
        totalCount: 0,
        sentimentScore: 0,
        headlines: []
      };
    }
  });
  
  // Aggregate articles by sector
  articles.forEach(article => {
    if (article.sector && sectorData[article.sector]) {
      sectorData[article.sector].articles.push(article);
      sectorData[article.sector].totalCount++;
      sectorData[article.sector].sentimentScore += article.sentimentScore;
      sectorData[article.sector].headlines.push(article.title);
    }
  });
  
  // Calculate final sentiment and generate summaries
  const aggregated = {};
  
  Object.keys(sectorData).forEach(sector => {
    const data = sectorData[sector];
    
    // Determine final sentiment
    let finalSentiment;
    if (data.sentimentScore > 0) {
      finalSentiment = 'positive';
    } else if (data.sentimentScore < 0) {
      finalSentiment = 'negative';
    } else {
      finalSentiment = 'neutral';
    }
    
    // Get top keywords
    const topKeywords = getTopKeywords(data.headlines, 2);
    
    // Generate reason phrase
    const reason = generateReasonPhrase(topKeywords, finalSentiment);
    
    aggregated[sector] = {
      count: data.totalCount,
      sentiment: finalSentiment,
      score: data.sentimentScore,
      reason: reason
    };
  });
  
  return aggregated;
}

/**
 * Find most active sector (highest article count)
 * @param {Object} aggregatedData - Aggregated sector data
 * @returns {Object|null} - { sector: string, count: number } or null
 */
export function getMostActiveSector(aggregatedData) {
  let maxCount = 0;
  let mostActive = null;
  
  Object.keys(aggregatedData).forEach(sector => {
    if (aggregatedData[sector].count > maxCount) {
      maxCount = aggregatedData[sector].count;
      mostActive = { sector, count: maxCount };
    }
  });
  
  return mostActive;
}

