/**
 * Sector Modal Component
 * Displays AI-powered sentiment analysis for a selected sector
 */

import { useEffect } from 'react';
import './SectorModal.css';

function SectorModal({ sector, articles, aiAnalysis, analyzing, onClose }) {
  // Handle ESC key to close modal - must be called before any early returns
  useEffect(() => {
    if (!sector || !articles || articles.length === 0) {
      return;
    }

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [sector, articles, onClose]);

  if (!sector || !articles || articles.length === 0) {
    return null;
  }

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

  const getSentimentColor = (sentiment) => {
    switch (sentiment) {
      case 'positive':
        return '#60a5fa';
      case 'negative':
        return '#f472b6';
      default:
        return '#94a3b8';
    }
  };

  const handleOverlayClick = (e) => {
    // Only close if clicking directly on overlay, not on modal content
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-header-content">
            <h2 className="modal-title">{sector}</h2>
            <span className="modal-subtitle">{articles.length} article{articles.length !== 1 ? 's' : ''} analyzed</span>
          </div>
          <button 
            className="modal-close" 
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }} 
            aria-label="Close modal"
            title="Close (ESC)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
        
        <div className="modal-body">
          {analyzing ? (
            <div className="ai-analyzing">
              <div className="ai-spinner"></div>
              <h3>🤖 AI Analyzing Sector Sentiment...</h3>
              <p>Processing {articles.length} articles to determine overall sentiment and key factors</p>
            </div>
          ) : aiAnalysis ? (
            <div className="ai-analysis-result">
              <div className="sentiment-summary" style={{ borderColor: getSentimentColor(aiAnalysis.sentiment) }}>
                <div className="sentiment-header">
                  <span className="sentiment-icon">{getSentimentEmoji(aiAnalysis.sentiment)}</span>
                  <div className="sentiment-info">
                    <h3 className="sentiment-label" style={{ color: getSentimentColor(aiAnalysis.sentiment) }}>
                      {aiAnalysis.sentiment.charAt(0).toUpperCase() + aiAnalysis.sentiment.slice(1)} Sentiment
                    </h3>
                    {aiAnalysis.confidence && (
                      <span className="confidence-badge">
                        {aiAnalysis.confidence}% Confidence
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="reasoning-section">
                  <h4 className="reasoning-title">📊 Detailed Analysis & Solid Reasons</h4>
                  <div className="reasoning-text">
                    {aiAnalysis.reasoning.split('. ').filter(s => s.trim()).map((sentence, index, array) => (
                      <p key={index} className="reasoning-sentence">
                        {index === 0 && <strong>Analysis:</strong>} {sentence.trim()}{index < array.length - 1 ? '.' : ''}
                      </p>
                    ))}
                  </div>
                </div>

                {aiAnalysis.keyFactors && aiAnalysis.keyFactors.length > 0 ? (
                  <div className="key-factors">
                    <h4 className="factors-title">🔑 Key Factors Driving {aiAnalysis.sentiment.charAt(0).toUpperCase() + aiAnalysis.sentiment.slice(1)} Sentiment</h4>
                    <ul className="factors-list">
                      {aiAnalysis.keyFactors.map((factor, index) => (
                        <li key={index}>
                          <span className="factor-number">{index + 1}</span>
                          <span className="factor-text">{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="key-factors">
                    <h4 className="factors-title">🔑 Key Observations</h4>
                    <ul className="factors-list">
                      <li>
                        <span className="factor-number">1</span>
                        <span className="factor-text">Analysis based on {articles.length} recent news articles</span>
                      </li>
                      <li>
                        <span className="factor-number">2</span>
                        <span className="factor-text">Sentiment determined through comprehensive article analysis</span>
                      </li>
                      <li>
                        <span className="factor-number">3</span>
                        <span className="factor-text">Confidence level: {aiAnalysis.confidence || 'N/A'}%</span>
                      </li>
                    </ul>
                  </div>
                )}
              </div>

              <div className="articles-summary">
                <h4 className="summary-title">📰 News Summary</h4>
                <div className="articles-grid">
                  {articles.slice(0, 6).map((article, index) => (
                    <div key={index} className="article-preview">
                      <span className="article-sentiment-badge" style={{ 
                        backgroundColor: getSentimentColor(article.sentiment) + '20',
                        color: getSentimentColor(article.sentiment)
                      }}>
                        {getSentimentEmoji(article.sentiment)}
                      </span>
                      <p className="article-title-preview">{article.title}</p>
                    </div>
                  ))}
                </div>
                {articles.length > 6 && (
                  <p className="more-articles">+ {articles.length - 6} more articles analyzed</p>
                )}
              </div>
            </div>
          ) : (
            <div className="no-analysis">
              <p>Analysis not available</p>
            </div>
          )}
        </div>
        
        <div className="modal-footer">
          <p className="article-count">
            <span className="article-count-icon">🤖</span>
            AI-powered sentiment analysis for {sector} sector
          </p>
        </div>
      </div>
    </div>
  );
}

export default SectorModal;
