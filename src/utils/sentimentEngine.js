/**
 * Rule-Based Sentiment Detection Engine
 * Analyzes text for positive/negative keywords and assigns sentiment score
 * No AI/ML APIs - pure rule-based logic
 */

// Positive sentiment keywords
const positiveKeywords = [
  'growth', 'profit', 'rally', 'gain', 'strong', 'expansion', 'beat', 'surge',
  'rise', 'increase', 'up', 'higher', 'boost', 'improve', 'success', 'win',
  'positive', 'optimistic', 'bullish', 'outperform', 'upgrade', 'exceed',
  'record', 'milestone', 'breakthrough', 'advance', 'soar', 'jump', 'climb'
];

// Negative sentiment keywords
const negativeKeywords = [
  'fall', 'decline', 'loss', 'weak', 'downgrade', 'slowdown', 'drop', 'miss',
  'down', 'lower', 'decrease', 'reduce', 'cut', 'negative', 'pessimistic',
  'bearish', 'underperform', 'concern', 'worry', 'risk', 'crisis', 'crash',
  'plunge', 'tumble', 'slump', 'dip', 'shrink', 'contract', 'fail', 'struggle'
];

/**
 * Analyze sentiment of text
 * @param {string} text - Text to analyze (title + description)
 * @returns {Object} - { sentiment: 'positive'|'negative'|'neutral', score: number }
 */
export function analyzeSentiment(text = '') {
  const lowerText = text.toLowerCase();
  
  let positiveCount = 0;
  let negativeCount = 0;
  
  // Count positive keywords
  positiveKeywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches) {
      positiveCount += matches.length;
    }
  });
  
  // Count negative keywords
  negativeKeywords.forEach(keyword => {
    const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches) {
      negativeCount += matches.length;
    }
  });
  
  // Determine sentiment
  let sentiment;
  let score;
  
  if (positiveCount > negativeCount) {
    sentiment = 'positive';
    score = 1;
  } else if (negativeCount > positiveCount) {
    sentiment = 'negative';
    score = -1;
  } else {
    sentiment = 'neutral';
    score = 0;
  }
  
  return { sentiment, score };
}

