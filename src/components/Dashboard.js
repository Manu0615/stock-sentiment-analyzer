/**
 * Dashboard Component
 * Main dashboard with Fetch & Analyze functionality
 */

import { useState } from 'react';
import { fetchAllNews } from '../utils/rssFetcher';
import { classifySector, sectorKeywords } from '../utils/sectorMapping';
import { analyzeSentiment } from '../utils/sentimentEngine';
import { aggregateBySector, getMostActiveSector } from '../utils/aggregator';
import { analyzeSectorWithAI } from '../utils/aiAnalyzer';
import { OPENAI_API_KEY } from '../config/apiConfig';
import SectorModal from './SectorModal';
import './Dashboard.css';

function Dashboard({ username, onLogout, onNavigateToWatchlist }) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [selectedSector, setSelectedSector] = useState(null);
  const [processedArticles, setProcessedArticles] = useState([]);
  const [analyzingSector, setAnalyzingSector] = useState(false);
  
  // Get all sectors
  const allSectors = Object.keys(sectorKeywords);

  /**
   * Filter articles within last 48 hours from click time
   * More lenient date parsing to handle various RSS date formats
   */
  function filterLast48Hours(articles, clickTime) {
    const last48Hours = new Date(clickTime.getTime() - 48 * 60 * 60 * 1000);
    const validArticles = [];
    const invalidDateArticles = [];
    
    articles.forEach(article => {
      if (!article.pubDate) {
        // If no date, include it (assume recent)
        invalidDateArticles.push(article);
        return;
      }
      
      try {
        let articleDate = new Date(article.pubDate);
        
        // If date parsing failed, try alternative formats
        if (isNaN(articleDate.getTime())) {
          // Try parsing as ISO string or other formats
          articleDate = new Date(article.pubDate.replace(/,/g, ''));
        }
        
        if (!isNaN(articleDate.getTime())) {
          // Include articles from last 48 hours (with some buffer for timezone issues)
          const hoursDiff = (clickTime - articleDate) / (1000 * 60 * 60);
          if (hoursDiff >= -2 && hoursDiff <= 50) { // Allow 2 hours in future (timezone) and 50 hours past
            validArticles.push(article);
          }
        } else {
          // If still can't parse, include it anyway (assume recent)
          invalidDateArticles.push(article);
        }
      } catch (e) {
        console.warn('Date parsing issue:', article.pubDate, e);
        invalidDateArticles.push(article);
      }
    });
    
    // Include articles with valid dates in 48h window, plus articles without dates (assume recent)
    const result = [...validArticles];
    
    // Add articles without valid dates (assume they're recent) - be more lenient
    if (invalidDateArticles.length > 0) {
      // Include all articles without dates if we have less than 20 articles total
      if (result.length < 20) {
        result.push(...invalidDateArticles.slice(0, 30));
      } else {
        // If we already have some articles, add a reasonable number
        result.push(...invalidDateArticles.slice(0, 20));
      }
    }
    
    return result;
  }

  /**
   * Process articles: classify sector, analyze sentiment
   * More lenient - try to classify as many articles as possible
   */
  function processArticles(articles) {
    const processed = articles.map(article => {
      const sector = classifySector(article.title, article.description);
      const sentiment = analyzeSentiment(`${article.title} ${article.description}`);
      
      return {
        ...article,
        sector,
        sentiment: sentiment.sentiment,
        sentimentScore: sentiment.score
      };
    });
    
    // Filter out articles without sector classification
    const classified = processed.filter(article => article.sector !== null);
    
    // Log classification stats
    console.log(`Total articles: ${articles.length}`);
    console.log(`Classified articles: ${classified.length}`);
    console.log(`Unclassified: ${articles.length - classified.length}`);
    
    // Show breakdown by sector
    const sectorCounts = {};
    classified.forEach(article => {
      sectorCounts[article.sector] = (sectorCounts[article.sector] || 0) + 1;
    });
    console.log('Articles by sector:', sectorCounts);
    
    return classified;
  }

  const handleFetchAndAnalyze = async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    
    try {
      // Capture current timestamp
      const clickTime = new Date();
      
      // Fetch all news
      console.log('Fetching news...');
      const allArticles = await fetchAllNews();
      console.log(`Fetched ${allArticles.length} articles`);
      
      // Filter articles within last 48 hours
      const filteredArticles = filterLast48Hours(allArticles, clickTime);
      console.log(`${filteredArticles.length} articles within last 48 hours`);
      
      // Process articles (classify sector, analyze sentiment)
      const processedArticles = processArticles(filteredArticles);
      console.log(`${processedArticles.length} articles classified into sectors`);
      
      // Debug: Show sample of unclassified articles
      const unclassified = filteredArticles.filter(a => {
        const sector = classifySector(a.title, a.description);
        return sector === null;
      });
      if (unclassified.length > 0 && unclassified.length <= 5) {
        console.log('Sample unclassified articles:', unclassified.map(a => a.title));
      }
      
      // Store processed articles for modal display
      setProcessedArticles(processedArticles);
      
      // Aggregate by sector
      const aggregated = aggregateBySector(processedArticles);
      
      // Get most active sector
      const mostActive = getMostActiveSector(aggregated);
      
      setResults({
        clickTime,
        aggregated,
        mostActive,
        totalArticles: processedArticles.length,
        totalFetched: allArticles.length,
        totalFiltered: filteredArticles.length
      });
    } catch (err) {
      console.error('Error fetching and analyzing:', err);
      setError('Failed to fetch and analyze news. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getSentimentEmoji = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '🟢';
      case 'negative':
        return '🔴';
      default:
        return '⚪';
    }
  };

  const handleSectorClick = async (sector) => {
    // Filter articles for the selected sector
    const sectorArticles = processedArticles.filter(article => article.sector === sector);
    
    if (sectorArticles.length === 0) {
      setError('No articles found for this sector.');
      return;
    }

    setAnalyzingSector(true);
    setSelectedSector({ name: sector, articles: sectorArticles, aiAnalysis: null });

    try {
      // Use AI to analyze the sector
      // API key is configured in src/config/apiConfig.js
      const apiKey = OPENAI_API_KEY && OPENAI_API_KEY !== 'YOUR_OPENAI_API_KEY_HERE' 
        ? OPENAI_API_KEY 
        : null;
      const aiAnalysis = await analyzeSectorWithAI(sectorArticles, sector, apiKey);
      
      setSelectedSector({ 
        name: sector, 
        articles: sectorArticles, 
        aiAnalysis: aiAnalysis 
      });
    } catch (err) {
      console.error('AI Analysis error:', err);
      setError(`AI analysis failed: ${err.message}. Using rule-based analysis instead.`);
      
      // Fallback to rule-based aggregation
      const aggregated = aggregateBySector(sectorArticles);
      const sectorData = aggregated[sector];
      
      setSelectedSector({ 
        name: sector, 
        articles: sectorArticles, 
        aiAnalysis: {
          sentiment: sectorData.sentiment,
          reasoning: `Based on ${sectorArticles.length} articles: ${sectorData.reason}`,
          confidence: 70
        }
      });
    } finally {
      setAnalyzingSector(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedSector(null);
    setAnalyzingSector(false);
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header-bar">
        <div className="header-left">
          <h1 className="dashboard-title">📊 Sector Pulse</h1>
          <span className="dashboard-subtitle">Last 48 Hours Intelligence</span>
        </div>
        <div className="header-right">
          <button type="button" onClick={onNavigateToWatchlist} className="watchlist-nav-button">
            📋 My Watchlist
          </button>
          <span className="user-greeting">Welcome, {username}</span>
          <button onClick={onLogout} className="logout-button">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" y1="12" x2="9" y2="12"></line>
            </svg>
            Logout
          </button>
        </div>
      </div>
      
      <div className="dashboard-content">
        <button 
          onClick={handleFetchAndAnalyze} 
          className="fetch-button"
          disabled={loading}
        >
          {loading ? (
            <>
              <span className="button-spinner"></span>
              Processing...
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
              </svg>
              Fetch & Analyze
            </>
          )}
        </button>

        {loading && (
          <div className="loading-spinner">
            <div className="spinner"></div>
            <p>Fetching and analyzing news...</p>
          </div>
        )}

        {error && (
          <div className="error-message">
            {error}
          </div>
        )}

        <div className="results-section">
          {results && results.mostActive && (
            <div className="most-active">
              <span className="most-active-icon">🔥</span>
              <div className="most-active-content">
                <strong>Most Active Sector:</strong> {results.mostActive.sector}
                <span className="most-active-count">{results.mostActive.count} news items</span>
              </div>
            </div>
          )}

          <div className="sector-list">
            {allSectors.map(sector => {
              const hasNews = results && results.aggregated && results.aggregated[sector];
              const data = hasNews ? results.aggregated[sector] : null;
              const isHighlighted = hasNews && data.count > 0;
              
              return (
                <div 
                  key={sector} 
                  className={`sector-item ${isHighlighted ? 'has-news' : 'no-news'}`}
                  onClick={() => {
                    if (isHighlighted) {
                      handleSectorClick(sector);
                    }
                  }}
                >
                  <div className="sector-header">
                    <span className="sector-name">{sector}</span>
                    {isHighlighted ? (
                      <span className={`sector-sentiment sentiment-${data.sentiment}`}>
                        {getSentimentEmoji(data.sentiment)} {data.sentiment.charAt(0).toUpperCase() + data.sentiment.slice(1)}
                      </span>
                    ) : (
                      <span className="sector-status">No News</span>
                    )}
                  </div>
                  {isHighlighted && (
                    <>
                      <div className="sector-reason">
                        {data.reason}
                      </div>
                      <div className="sector-count">
                        <span className="count-badge">{data.count} article{data.count !== 1 ? 's' : ''}</span>
                        <span className="click-hint">Click to view →</span>
                      </div>
                    </>
                  )}
                  {!isHighlighted && (
                    <div className="sector-empty">
                      No recent news in this sector
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {results && Object.keys(results.aggregated).length === 0 && (
            <div className="no-results">
              <p>No sector-specific news found in the last 48 hours.</p>
              {results.totalFetched > 0 && (
                <p className="debug-info">
                  Fetched {results.totalFetched} articles, {results.totalFiltered} within time window.
                  Articles may not match sector keywords or RSS feeds may need time to update.
                </p>
              )}
            </div>
          )}
        </div>

        {selectedSector && (
          <SectorModal
            sector={selectedSector.name}
            articles={selectedSector.articles}
            aiAnalysis={selectedSector.aiAnalysis}
            analyzing={analyzingSector}
            onClose={handleCloseModal}
          />
        )}
      </div>
    </div>
  );
}

export default Dashboard;

