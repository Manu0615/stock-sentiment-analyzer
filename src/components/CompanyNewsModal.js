/**
 * Company News Modal
 * Shows latest news for a watchlist company and overall + per-article sentiment
 */

import { useEffect } from 'react';
import './CompanyNewsModal.css';

function getSentimentEmoji(sentiment) {
  switch (sentiment) {
    case 'positive':
      return '🟢';
    case 'negative':
      return '🔴';
    default:
      return '⚪';
  }
}

function getSentimentColor(sentiment) {
  switch (sentiment) {
    case 'positive':
      return '#60a5fa';
    case 'negative':
      return '#f472b6';
    default:
      return '#94a3b8';
  }
}

function CompanyNewsModal({ companyCode, articles, overallSentiment, loading, onClose }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [onClose]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div className="company-modal-overlay" onClick={handleOverlayClick}>
      <div className="company-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="company-modal-header">
          <div>
            <h2 className="company-modal-title">{companyCode}</h2>
            <span className="company-modal-subtitle">Latest news (last 48 hours)</span>
          </div>
          <button
            type="button"
            className="company-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="company-modal-body">
          {loading ? (
            <div className="company-modal-loading">
              <div className="company-modal-spinner" />
              <p>Fetching latest news...</p>
            </div>
          ) : (
            <>
              <div
                className="company-overall-sentiment"
                style={{
                  borderColor: getSentimentColor(overallSentiment),
                  backgroundColor: getSentimentColor(overallSentiment) + '15',
                }}
              >
                <span className="company-sentiment-emoji">{getSentimentEmoji(overallSentiment)}</span>
                <div>
                  <strong>Overall sentiment for {companyCode}:</strong>{' '}
                  <span style={{ color: getSentimentColor(overallSentiment), textTransform: 'capitalize' }}>
                    {overallSentiment}
                  </span>
                </div>
              </div>

              <h4 className="company-news-heading">News updates</h4>
              {articles.length === 0 ? (
                <p className="company-no-news">No recent news found for this company.</p>
              ) : (
                <ul className="company-news-list">
                  {articles.map((article, index) => (
                    <li key={index} className="company-news-item">
                      <span
                        className="company-news-sentiment-badge"
                        style={{
                          backgroundColor: getSentimentColor(article.sentiment) + '20',
                          color: getSentimentColor(article.sentiment),
                        }}
                      >
                        {getSentimentEmoji(article.sentiment)} {article.sentiment}
                      </span>
                      <div className="company-news-text">
                        <p className="company-news-title">{article.title}</p>
                        {article.link && (
                          <a
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="company-news-link"
                          >
                            Read article →
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>

        <div className="company-modal-footer">
          <p className="company-modal-count">
            {articles.length} article{articles.length !== 1 ? 's' : ''} • Click outside or ESC to close
          </p>
        </div>
      </div>
    </div>
  );
}

export default CompanyNewsModal;
