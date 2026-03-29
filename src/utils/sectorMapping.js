/**
 * Sector Keyword Mapping
 * Maps keywords to sectors for article classification
 * Each article is classified into ONE primary sector based on keyword matches
 */

export const sectorKeywords = {
  Banking: [
    'RBI', 'bank', 'HDFC', 'SBI', 'ICICI', 'Axis Bank', 'Kotak', 'PNB', 'Bank of Baroda', 'Yes Bank',
    'IndusInd', 'Federal Bank', 'IDFC', 'Bandhan', 'repo', 'loan', 'credit', 'deposit', 'NPA', 'NPAs',
    'non-performing', 'lending', 'interest rate', 'monetary policy', 'CRR', 'SLR', 'banking sector',
    'PSU bank', 'private bank', 'banking stocks', 'financial services', 'banking', 'banks', 'banker',
    'reserve bank', 'central bank', 'banking industry', 'financial institution', 'NBFC', 'fintech',
    'banking shares', 'bank stocks', 'lender', 'borrower', 'mortgage', 'banking news'
  ],
  IT: [
    'Infosys', 'TCS', 'Wipro', 'HCL', 'Tech Mahindra', 'LTIMindtree', 'Mphasis', 'Persistent',
    'tech', 'software', 'IT services', 'Nasdaq', 'US slowdown', 'IT sector', 'technology', 'digital',
    'cloud', 'AI', 'artificial intelligence', 'outsourcing', 'offshoring', 'IT stocks', 'software services',
    'IT companies', 'information technology', 'IT firm', 'tech company', 'software company', 'IT major',
    'tech stocks', 'IT shares', 'tech shares', 'digital transformation', 'cybersecurity', 'data center',
    'IT services', 'tech news', 'IT news', 'software stocks'
  ],
  Pharma: [
    'pharma', 'pharmaceutical', 'Sun Pharma', 'Dr Reddy', 'Cipla', 'Lupin', 'Aurobindo', 'Zydus',
    'Torrent', 'Glenmark', 'Cadila', 'medicine', 'drug', 'FDA', 'approval', 'clinical trial', 'biotech',
    'biotechnology', 'pharma stocks', 'healthcare', 'vaccine', 'API', 'formulation', 'pharma shares',
    'pharmaceutical stocks', 'drug approval', 'pharma news', 'healthcare stocks', 'biotech stocks'
  ],
  Auto: [
    'Maruti', 'Tata Motors', 'Mahindra', 'Bajaj Auto', 'Hero', 'Eicher', 'TVS', 'Ashok Leyland',
    'auto', 'automobile', 'auto sales', 'EV', 'electric vehicle', 'vehicle', 'car', 'two-wheeler',
    'four-wheeler', 'passenger vehicle', 'commercial vehicle', 'auto sector', 'automotive', 'auto stocks',
    'auto shares', 'car sales', 'vehicle sales', 'automobile stocks', 'auto news', 'EV stocks'
  ],
  FMCG: [
    'FMCG', 'Hindustan Unilever', 'HUL', 'Nestle', 'ITC', 'Britannia', 'Dabur', 'Colgate', 'Marico',
    'Godrej Consumer', 'Emami', 'fast-moving', 'consumer goods', 'FMCG sector', 'consumer staples',
    'FMCG stocks', 'packaged goods', 'retail', 'consumer products', 'FMCG shares', 'consumer stocks',
    'FMCG news', 'consumer goods stocks'
  ],
  Energy: [
    'energy', 'oil', 'gas', 'petroleum', 'ONGC', 'Reliance', 'BPCL', 'HPCL', 'IOC', 'GAIL', 'Adani',
    'crude', 'refinery', 'petrol', 'diesel', 'LPG', 'CNG', 'renewable', 'solar', 'wind', 'power',
    'electricity', 'NTPC', 'energy sector', 'oil & gas', 'energy stocks', 'power sector', 'energy shares',
    'oil stocks', 'gas stocks', 'power stocks', 'renewable energy', 'energy news'
  ],
  Realty: [
    'realty', 'real estate', 'DLF', 'Godrej Properties', 'Sobha', 'Prestige', 'Brigade', 'Indiabulls',
    'housing', 'property', 'residential', 'commercial', 'construction', 'builder', 'real estate sector',
    'realty stocks', 'infrastructure development', 'land', 'plot', 'real estate stocks', 'realty shares',
    'property stocks', 'real estate news', 'housing stocks'
  ],
  Metals: [
    'metal', 'steel', 'Tata Steel', 'JSW Steel', 'SAIL', 'Jindal Steel', 'Vedanta', 'Hindalco',
    'aluminum', 'copper', 'zinc', 'iron ore', 'mining', 'metals sector', 'steel stocks', 'base metals',
    'precious metals', 'gold', 'silver', 'mining stocks', 'steel shares', 'metal stocks', 'mining shares',
    'steel news', 'metal news', 'mining news'
  ],
  Telecom: [
    'telecom', 'telecommunication', 'Airtel', 'Vodafone Idea', 'Vi', 'Jio', 'Reliance Jio', 'Bharti Airtel',
    '5G', '4G', 'spectrum', 'ARPU', 'subscriber', 'telecom sector', 'telecom stocks', 'mobile', 'wireless',
    'telecom services', 'telecom shares', 'telecom news', 'mobile services', 'telecom stocks'
  ],
  Infrastructure: [
    'infrastructure', 'L&T', 'Larsen & Toubro', 'construction', 'roads', 'highways', 'bridges', 'ports',
    'airports', 'railways', 'metro', 'infrastructure development', 'EPC', 'engineering', 'infrastructure stocks',
    'capital goods', 'IRB', 'NHAI', 'infrastructure shares', 'construction stocks', 'infrastructure news',
    'capital goods stocks'
  ],
  'Global Markets': [
    'global', 'international', 'US market', 'European market', 'Asian market', 'dow jones', 'S&P 500',
    'NASDAQ', 'FTSE', 'Nikkei', 'Shanghai', 'global economy', 'world markets', 'international trade',
    'forex', 'currency', 'dollar', 'rupee', 'USD', 'INR', 'euro', 'pound', 'yen', 'global markets',
    'international markets', 'foreign markets', 'world economy', 'global news', 'international news'
  ]
};

/**
 * Classify an article into a sector based on keyword matching
 * More lenient matching to catch more articles
 * @param {string} title - Article title
 * @param {string} description - Article description/content
 * @returns {string|null} - Sector name or null if no match
 */
export function classifySector(title = '', description = '') {
  const text = `${title} ${description}`.toLowerCase();
  
  // Count matches for each sector
  const sectorScores = {};
  
  Object.keys(sectorKeywords).forEach(sector => {
    sectorScores[sector] = 0;
    sectorKeywords[sector].forEach(keyword => {
      const keywordLower = keyword.toLowerCase();
      
      // Try exact word boundary match first
      let regex = new RegExp(`\\b${keywordLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi');
      if (regex.test(text)) {
        sectorScores[sector] += 2; // Exact match gets higher score
      } else {
        // Try partial match (more lenient)
        if (text.includes(keywordLower)) {
          sectorScores[sector] += 1; // Partial match gets lower score
        }
      }
    });
  });
  
  // Find sector with highest score
  const maxScore = Math.max(...Object.values(sectorScores));
  
  // Lower threshold - accept if score is at least 1
  if (maxScore === 0) {
    return null; // No sector match
  }
  
  // Return first sector with max score
  for (const sector in sectorScores) {
    if (sectorScores[sector] === maxScore) {
      return sector;
    }
  }
  
  return null;
}

