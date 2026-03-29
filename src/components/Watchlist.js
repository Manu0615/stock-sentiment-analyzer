/**
 * My Watchlist Component
 * Add company codes, view list, and see latest news + sentiment per company
 */

import { useState, useEffect } from 'react';
import { fetchNewsForCompany } from '../utils/rssFetcher';
import { analyzeSentiment } from '../utils/sentimentEngine';
import CompanyNewsModal from './CompanyNewsModal';
import './Watchlist.css';

const WATCHLIST_STORAGE_KEY = 'sector_pulse_watchlist';

function getStoredWatchlist() {
  try {
    const raw = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveWatchlist(list) {
  localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(list));
}

function filterLast48Hours(articles, now) {
  const cutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  return articles.filter((article) => {
    if (!article.pubDate) return true;
    try {
      const d = new Date(article.pubDate);
      return !isNaN(d.getTime()) && d >= cutoff;
    } catch {
      return true;
    }
  });
}

function computeOverallSentiment(articlesWithSentiment) {
  if (!articlesWithSentiment.length) return 'neutral';
  const scores = articlesWithSentiment.map((a) => a.sentimentScore);
  const sum = scores.reduce((acc, s) => acc + s, 0);
  if (sum > 0) return 'positive';
  if (sum < 0) return 'negative';
  return 'neutral';
}

function Watchlist({ username, onLogout, onBackToDashboard }) {
  const [watchlist, setWatchlist] = useState(getStoredWatchlist);
  const [newCode, setNewCode] = useState('');
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [companyNews, setCompanyNews] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    saveWatchlist(watchlist);
  }, [watchlist]);

  const handleAdd = () => {
    const code = newCode.trim().toUpperCase() || newCode.trim();
    if (!code) return;
    if (watchlist.some((c) => c.toUpperCase() === code.toUpperCase())) {
      setError('Company already in watchlist');
      return;
    }
    setWatchlist((prev) => [...prev, code]);
    setNewCode('');
    setError(null);
  };

  const handleRemove = (code, e) => {
    e.stopPropagation();
    setWatchlist((prev) => prev.filter((c) => c !== code));
    if (selectedCompany === code) {
      setSelectedCompany(null);
      setCompanyNews(null);
    }
  };

  const handleCompanyClick = async (code) => {
    setLoading(true);
    setError(null);
    setSelectedCompany(code);
    setCompanyNews(null);

    try {
      const articles = await fetchNewsForCompany(code);
      const now = new Date();
      const filtered = filterLast48Hours(articles, now);
      const withSentiment = filtered.map((article) => {
        const text = `${article.title} ${article.description || ''}`;
        const { sentiment, score } = analyzeSentiment(text);
        return { ...article, sentiment, sentimentScore: score };
      });
      const overall = computeOverallSentiment(withSentiment);
      setCompanyNews({ articles: withSentiment, overallSentiment: overall });
    } catch (err) {
      console.error(err);
      setError('Failed to fetch news for this company.');
      setCompanyNews({ articles: [], overallSentiment: 'neutral' });
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setSelectedCompany(null);
    setCompanyNews(null);
  };

  return (
    <div className="watchlist-container">
      <div className="watchlist-header-bar">
        <div className="watchlist-header-left">
          <button type="button" className="watchlist-back" onClick={onBackToDashboard}>
            ← Sector Pulse
          </button>
          <div>
            <h1 className="watchlist-title">📋 My Watchlist</h1>
            <span className="watchlist-subtitle">Track companies and latest news</span>
          </div>
        </div>
        <div className="watchlist-header-right">
          <span className="user-greeting">Welcome, {username}</span>
          <button type="button" onClick={onLogout} className="logout-button">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      </div>

      <div className="watchlist-content">
        <div className="watchlist-add-section">
          <input
            type="text"
            placeholder="Add company code (e.g. RELIANCE, TCS, INFY, HDFC)"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            className="watchlist-input"
          />
          <button type="button" onClick={handleAdd} className="watchlist-add-btn">
            Add
          </button>
        </div>
        {error && <div className="watchlist-error">{error}</div>}

        <div className="watchlist-list-section">
          <h2 className="watchlist-list-title">Your companies</h2>
          {watchlist.length === 0 ? (
            <div className="watchlist-empty">
              <p>No companies added yet.</p>
              <p className="watchlist-empty-hint">Add company codes above (e.g. RELIANCE, TCS, INFY) and click on a company to see latest news and sentiment.</p>
            </div>
          ) : (
            <ul className="watchlist-list">
              {watchlist.map((code) => (
                <li
                  key={code}
                  className="watchlist-item"
                  onClick={() => handleCompanyClick(code)}
                >
                  <span className="watchlist-item-code">{code}</span>
                  <button
                    type="button"
                    className="watchlist-remove"
                    onClick={(e) => handleRemove(code, e)}
                    title="Remove from watchlist"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selectedCompany && (
        <CompanyNewsModal
          companyCode={selectedCompany}
          articles={companyNews?.articles || []}
          overallSentiment={companyNews?.overallSentiment || 'neutral'}
          loading={loading}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default Watchlist;
