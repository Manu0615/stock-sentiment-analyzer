/**
 * AI Sentiment Analyzer
 * Uses AI API to analyze sector sentiment and provide reasoning
 * Supports multiple AI providers
 */

/**
 * Analyze sector sentiment using Hugging Face Inference API (Free)
 * @param {Array} articles - Array of articles for the sector
 * @param {string} sector - Sector name
 * @returns {Promise<Object>} - { sentiment: string, reasoning: string, confidence: number }
 */
export async function analyzeWithHuggingFace(articles, sector) {
  try {
    // Combine article titles and descriptions
    const text = articles
      .slice(0, 10) // Limit to first 10 articles to avoid token limits
      .map(article => `${article.title}. ${article.description || ''}`)
      .join(' ')
      .substring(0, 2000); // Limit text length

    // Use Hugging Face's free sentiment analysis model
    const response = await fetch(
      'https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
      }
    );

    if (!response.ok) {
      throw new Error(`Hugging Face API error: ${response.status}`);
    }

    const result = await response.json();
    
    // Process the result
    if (Array.isArray(result) && result[0] && Array.isArray(result[0])) {
      const scores = result[0];
      const positiveScore = scores.find(s => s.label === 'POSITIVE')?.score || 0;
      const negativeScore = scores.find(s => s.label === 'NEGATIVE')?.score || 0;
      const neutralScore = scores.find(s => s.label === 'NEUTRAL')?.score || 0;

      let sentiment = 'neutral';
      let confidence = neutralScore;

      if (positiveScore > negativeScore && positiveScore > neutralScore) {
        sentiment = 'positive';
        confidence = positiveScore;
      } else if (negativeScore > positiveScore && negativeScore > neutralScore) {
        sentiment = 'negative';
        confidence = negativeScore;
      }

      // Generate reasoning and key factors FROM the actual headlines
      const reasoning = generateReasoning(sentiment, articles, sector, confidence);
      const keyFactors = getKeyFactorsFromNews(articles, 5);

      return {
        sentiment,
        reasoning,
        keyFactors,
        confidence: Math.round(confidence * 100)
      };
    }

    throw new Error('Unexpected API response format');
  } catch (error) {
    console.error('Hugging Face API error:', error);
    throw error;
  }
}

/**
 * Analyze sector sentiment using OpenAI API (requires API key)
 * @param {Array} articles - Array of articles for the sector
 * @param {string} sector - Sector name
 * @param {string} apiKey - OpenAI API key
 * @returns {Promise<Object>} - { sentiment: string, reasoning: string, confidence: number }
 */
export async function analyzeWithOpenAI(articles, sector, apiKey) {
  try {
    // Combine article titles
    const headlines = articles
      .slice(0, 15) // Limit to first 15 articles
      .map(article => `- ${article.title}`)
      .join('\n');

    const prompt = `You are a financial analyst. Analyze ONLY the news headlines below for the ${sector} sector.

CRITICAL: Your reasoning and keyFactors MUST be derived ONLY from these headlines. Do NOT use generic reasons. Each headline set is different—your answer must reflect ONLY what these specific headlines say.

Headlines for ${sector}:
${headlines}

Tasks:
1. Decide overall sentiment: positive, negative, or neutral (based only on these headlines).
2. Write 4-6 sentences of reasoning. In your reasoning you MUST:
   - Quote or paraphrase specific headlines (e.g. "Headlines mention X and Y").
   - Name specific companies, events, or numbers from the headlines where relevant.
   - Explain why those specific points lead to your sentiment. Do not repeat generic factors.
3. List 3-5 key factors. Each factor MUST be a specific point from the headlines above (e.g. "RBI rate cut expectations", "Maruti EV sales data", "TCS deal announcement"), NOT generic ones like "market conditions" or "earnings reports".

Respond with valid JSON only:
{
  "sentiment": "positive|negative|neutral",
  "reasoning": "Your detailed reasoning citing specific headlines and facts from above",
  "keyFactors": ["exact factor from headlines 1", "exact factor from headlines 2", "..."]
}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a financial news analyst. You MUST base your reasoning and keyFactors ONLY on the headlines provided in the user message. Never use generic reasons—every reason and factor must be traceable to a specific headline. Different sectors will have different headlines; your response must be unique to those headlines.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`OpenAI API error: ${errorData.error?.message || response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';

    // Try to parse JSON from response
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          sentiment: parsed.sentiment?.toLowerCase() || 'neutral',
          reasoning: parsed.reasoning || 'Analysis completed',
          keyFactors: parsed.keyFactors || [],
          confidence: 85 // OpenAI doesn't provide confidence scores
        };
      }
    } catch (e) {
      console.warn('Failed to parse JSON from OpenAI response');
    }

    // Fallback: extract sentiment from text
    const lowerContent = content.toLowerCase();
    let sentiment = 'neutral';
    if (lowerContent.includes('positive') || lowerContent.includes('bullish') || lowerContent.includes('growth')) {
      sentiment = 'positive';
    } else if (lowerContent.includes('negative') || lowerContent.includes('bearish') || lowerContent.includes('decline')) {
      sentiment = 'negative';
    }

    return {
      sentiment,
      reasoning: content.substring(0, 300),
      confidence: 80
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    throw error;
  }
}

/**
 * Extract reasons and key factors FROM the actual headlines (not generic lists)
 * Returns { reasonPhrases: string[], keyFactors: string[] }
 */
function extractReasonsFromHeadlines(articles, sentiment) {
  const commonWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be', 'been', 'have', 'has', 'had',
    'will', 'would', 'could', 'should', 'may', 'might', 'this', 'that', 'news', 'says',
    'india', 'indian', 'market', 'markets', 'stock', 'stocks', 'share', 'shares', 'price', 'prices'
  ]);

  const reasonPhrases = [];
  const factorSet = new Set();

  // Extract short meaningful phrases (2-6 words) from each headline
  articles.forEach((article) => {
    const title = article.title;
    const words = title.replace(/[^\w\s'-]/g, ' ').split(/\s+/).filter(Boolean);

    for (let len = 4; len >= 2; len--) {
      for (let i = 0; i <= words.length - len; i++) {
        const phrase = words.slice(i, i + len).join(' ').toLowerCase();
        const phraseWords = phrase.split(/\s+/);
        const meaningful = phraseWords.filter(w => w.length > 1 && !commonWords.has(w));
        if (meaningful.length >= 2 && phrase.length >= 8 && phrase.length <= 50) {
          const capped = phrase.replace(/\b\w/g, c => c.toUpperCase());
          if (!reasonPhrases.includes(capped) && !factorSet.has(capped)) {
            reasonPhrases.push(capped);
            factorSet.add(capped);
          }
        }
      }
    }
  });

  // Also add headline snippets (first 40–60 chars of unique headlines) as factors
  const seen = new Set();
  articles.slice(0, 8).forEach((article) => {
    const t = article.title.trim();
    const key = t.length > 30 ? t.substring(0, 30) : t;
    if (seen.has(key)) return;
    seen.add(key);
    const snippet = t.length > 55 ? t.substring(0, 55) + '…' : t;
    if (snippet.length > 15) {
      factorSet.add(snippet);
      if (!reasonPhrases.includes(snippet)) reasonPhrases.push(snippet);
    }
  });

  const keyFactors = Array.from(factorSet).slice(0, 6);
  return { reasonPhrases: reasonPhrases.slice(0, 5), keyFactors };
}

/**
 * Generate reasoning based on sentiment and articles — uses ONLY content from the news
 */
function generateReasoning(sentiment, articles, sector, confidence) {
  const articleCount = articles.length;
  const positiveArticles = articles.filter(a => a.sentiment === 'positive').length;
  const negativeArticles = articles.filter(a => a.sentiment === 'negative').length;
  const neutralArticles = articles.filter(a => a.sentiment === 'neutral').length;

  const { reasonPhrases, keyFactors } = extractReasonsFromHeadlines(articles, sentiment);
  const confidencePct = Math.round(confidence * 100);

  let reasoning = `Based on ${articleCount} news articles in the ${sector} sector, the overall sentiment is ${sentiment.toUpperCase()} (${confidencePct}% confidence). `;
  reasoning += `Of these, ${positiveArticles} were positive, ${negativeArticles} negative, and ${neutralArticles} neutral. `;

  if (reasonPhrases.length > 0) {
    reasoning += `From the headlines, the main themes are: ${reasonPhrases.slice(0, 3).join('; ')}. `;
  }

  if (sentiment === 'positive') {
    reasoning += `The positive read is supported by specific developments in the news, including favorable outcomes and growth-related coverage in the above headlines.`;
  } else if (sentiment === 'negative') {
    reasoning += `The negative read is supported by specific concerns and downside developments mentioned in the above headlines.`;
  } else {
    reasoning += `The mixed or neutral read reflects balanced positive and negative themes in the headlines.`;
  }

  return reasoning;
}

/**
 * Get key factors derived from actual headlines (for display in UI)
 */
export function getKeyFactorsFromNews(articles, maxFactors = 5) {
  const { keyFactors } = extractReasonsFromHeadlines(articles || [], 'neutral');
  return keyFactors.slice(0, maxFactors);
}

/**
 * Analyze sector using AI (tries Hugging Face first, falls back to rule-based)
 * @param {Array} articles - Array of articles for the sector
 * @param {string} sector - Sector name
 * @param {string} openAIApiKey - Optional OpenAI API key
 * @returns {Promise<Object>} - { sentiment: string, reasoning: string, confidence: number }
 */
export async function analyzeSectorWithAI(articles, sector, openAIApiKey = null) {
  // If OpenAI API key is provided, use it
  if (openAIApiKey && openAIApiKey.trim()) {
    try {
      return await analyzeWithOpenAI(articles, sector, openAIApiKey);
    } catch (error) {
      console.warn('OpenAI analysis failed, trying Hugging Face:', error);
      // Fall through to Hugging Face
    }
  }

  // Try Hugging Face (free, no API key needed)
  try {
    return await analyzeWithHuggingFace(articles, sector);
  } catch (error) {
    console.warn('Hugging Face analysis failed, using rule-based fallback:', error);
    
    // Fallback to rule-based analysis
    const positiveCount = articles.filter(a => a.sentiment === 'positive').length;
    const negativeCount = articles.filter(a => a.sentiment === 'negative').length;
    const total = articles.length;

    let sentiment = 'neutral';
    if (positiveCount > negativeCount) {
      sentiment = 'positive';
    } else if (negativeCount > positiveCount) {
      sentiment = 'negative';
    }

    const keyFactors = getKeyFactorsFromNews(articles, 5);
    return {
      sentiment,
      reasoning: generateReasoning(sentiment, articles, sector, 0.6),
      keyFactors,
      confidence: Math.round((Math.max(positiveCount, negativeCount) / total) * 100)
    };
  }
}

