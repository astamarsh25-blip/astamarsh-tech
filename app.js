/* ==========================================================================
   AstaMarsh Tech — Autonomous World Tech News Engine
   Multi-source live collector, smart categorizer, deduplicator, auto-refresher,
   smooth transitions, interactive reader, bookmarks, and PWA support.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEYS = {
    articles: 'astamarsh_articles_v1',
    lastSync: 'astamarsh_last_sync_v1',
    bookmarks: 'astamarsh_bookmarks_v1',
    theme: 'astamarsh_theme_v1',
    interval: 'astamarsh_interval_v1'
  };

  const CATEGORY_META = {
    all: { label: 'All Stories', short: 'ALL' },
    ai: { label: 'AI & ML', short: 'AI & ML' },
    gadgets: { label: 'Gadgets', short: 'GADGETS' },
    security: { label: 'Cybersecurity', short: 'SECURITY' },
    software: { label: 'Software & Dev', short: 'SOFTWARE' },
    space: { label: 'Space & Science', short: 'SPACE' },
    startups: { label: 'Startups', short: 'STARTUPS' },
    saved: { label: 'Saved', short: 'SAVED' }
  };

  // Verified fallback images pool (used only if a feed item has no image or fails to load)
  const FALLBACK_IMAGES = window.ASTAMARSH_FALLBACK_IMAGES || {
    ai: ['https://images.unsplash.com/photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=1200&q=80'],
    gadgets: ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80'],
    security: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80'],
    software: ['https://images.unsplash.com/photo-1661877737564-3dfd7282efcb?auto=format&fit=crop&w=1200&q=80'],
    space: ['https://images.unsplash.com/photo-1457364887197-9150188c107b?auto=format&fit=crop&w=1200&q=80'],
    startups: ['https://images.unsplash.com/photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=1200&q=80']
  };

  // Autonomous global news sources
  const LIVE_SOURCES = [
    { id: 'techcrunch', name: 'TechCrunch', type: 'rss', url: 'https://techcrunch.com/feed/', defaultCategory: 'startups' },
    { id: 'theverge', name: 'The Verge', type: 'rss', url: 'https://www.theverge.com/rss/index.xml', defaultCategory: 'gadgets' },
    { id: 'arstechnica', name: 'Ars Technica', type: 'rss', url: 'https://feeds.arstechnica.com/arstechnica/index', defaultCategory: 'software' },
    { id: 'wired', name: 'Wired', type: 'rss', url: 'https://www.wired.com/feed/rss', defaultCategory: 'ai' },
    { id: 'bbc', name: 'BBC Tech', type: 'rss', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', defaultCategory: 'gadgets' },
    { id: 'mittr', name: 'MIT Tech Review', type: 'rss', url: 'https://www.technologyreview.com/feed/', defaultCategory: 'ai' },
    { id: 'devto', name: 'DEV Community', type: 'devto', url: 'https://dev.to/api/articles?top=3&per_page=18', defaultCategory: 'software' },
    { id: 'hn', name: 'Hacker News', type: 'hn', url: 'https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=16', defaultCategory: 'software' },
    { id: 'snapi', name: 'Spaceflight News', type: 'snapi', url: 'https://api.spaceflightnewsapi.net/v4/articles/?limit=10', defaultCategory: 'space' }
  ];

  // App state
  const state = {
    articles: [],
    filtered: [],
    bookmarks: new Set(),
    sourceStatus: {},
    category: 'all',
    searchQuery: '',
    sortBy: 'newest',
    visibleCount: 12,
    refreshIntervalMs: 600000,
    nextRefreshAt: null,
    lastSyncAt: null,
    syncing: false,
    activeArticle: null,
    deferredInstallPrompt: null
  };

  let refreshTimerId = null;
  let countdownTimerId = null;
  let revealObserver = null;

  // DOM helpers
  const $ = (id) => document.getElementById(id);
  const el = {
    scrollProgress: $('scrollProgress'),
    siteHeader: $('siteHeader'),
    tickerTrack: $('tickerTrack'),
    searchInput: $('searchInput'),
    syncBtn: $('syncBtn'),
    syncLabel: $('syncLabel'),
    savedToggleBtn: $('savedToggleBtn'),
    savedCount: $('savedCount'),
    themeToggleBtn: $('themeToggleBtn'),
    categoryTabs: $('categoryTabs'),
    feedStatusChip: $('feedStatusChip'),
    feedStatusText: $('feedStatusText'),
    lastUpdatedText: $('lastUpdatedText'),
    refreshInterval: $('refreshInterval'),
    countdownChip: $('countdownChip'),
    shareSiteBtn: $('shareSiteBtn'),
    heroSection: $('heroSection'),
    heroGrid: $('heroGrid'),
    feedHeading: $('feedHeading'),
    feedSub: $('feedSub'),
    sortSelect: $('sortSelect'),
    activeFilterBar: $('activeFilterBar'),
    activeFilterText: $('activeFilterText'),
    clearFilterBtn: $('clearFilterBtn'),
    newsGrid: $('newsGrid'),
    emptyState: $('emptyState'),
    emptyTitle: $('emptyTitle'),
    emptyDesc: $('emptyDesc'),
    emptyResetBtn: $('emptyResetBtn'),
    loadMoreWrap: $('loadMoreWrap'),
    loadMoreBtn: $('loadMoreBtn'),
    trendingList: $('trendingList'),
    sourcesList: $('sourcesList'),
    sourcesActiveBadge: $('sourcesActiveBadge'),
    installAppBtn: $('installAppBtn'),
    copySiteLinkBtn: $('copySiteLinkBtn'),
    readerModal: $('readerModal'),
    modalCloseBtn: $('modalCloseBtn'),
    modalImage: $('modalImage'),
    modalCategory: $('modalCategory'),
    modalSource: $('modalSource'),
    modalTime: $('modalTime'),
    modalReadTime: $('modalReadTime'),
    modalTitle: $('modalTitle'),
    modalAuthor: $('modalAuthor'),
    modalSummary: $('modalSummary'),
    modalTags: $('modalTags'),
    modalOriginalLink: $('modalOriginalLink'),
    modalLinkSource: $('modalLinkSource'),
    modalBookmarkBtn: $('modalBookmarkBtn'),
    modalBookmarkLabel: $('modalBookmarkLabel'),
    toastStack: $('toastStack'),
    backToTopBtn: $('backToTopBtn'),
    footerYear: $('footerYear')
  };

  /* ------------------------------------------------------------------------
     Utility Functions
     ------------------------------------------------------------------------ */

  function safeJsonParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h) + str.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    try {
      const parsed = new URL(url.trim(), window.location.href);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
      return '';
    } catch {
      return '';
    }
  }

  function stripHtml(html) {
    if (!html) return '';
    const temp = document.createElement('div');
    temp.innerHTML = String(html);
    return (temp.textContent || temp.innerText || '').replace(/\s+/g, ' ').trim();
  }

  function extractFirstImageFromHtml(html) {
    if (!html || typeof html !== 'string') return '';
    const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (!match) return '';
    const src = match[1].replace(/&amp;/g, '&');
    if (isBadImageUrl(src)) return '';
    return sanitizeUrl(src);
  }

  function isBadImageUrl(url) {
    if (!url) return true;
    const lower = url.toLowerCase();
    return (
      lower.startsWith('data:') ||
      lower.includes('pixel') ||
      lower.includes('tracking') ||
      lower.includes('1x1') ||
      lower.includes('feedburner') ||
      lower.includes('doubleclick') ||
      lower.includes('gravatar.com/avatar') ||
      lower.endsWith('.gif')
    );
  }

  function getFallbackImage(category, seed = '') {
    const pool = FALLBACK_IMAGES[category] || FALLBACK_IMAGES.ai;
    const index = hashString(String(seed || Math.random())) % pool.length;
    return pool[index];
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function truncate(str, max = 180) {
    const clean = String(str || '').trim();
    if (clean.length <= max) return clean;
    return clean.slice(0, max - 1).trimEnd() + '…';
  }

  function classifyCategory(title, summary, tags, defaultCategory) {
    const text = `${title} ${summary} ${(tags || []).join(' ')}`.toLowerCase();
    const rules = [
      ['ai', /\b(ai|artificial intelligence|llm|gpt|gemini|claude|openai|anthropic|deepmind|neural|machine learning|generative|chatbot|robot|robotics|copilot|transformer|model)\b/],
      ['security', /\b(cyber|security|hack|hacker|breach|ransomware|malware|vulnerability|zero-day|patch|phishing|encryption|privacy|spyware|firewall|vpn|exploit)\b/],
      ['space', /\b(space|nasa|spacex|rocket|orbit|satellite|moon|mars|telescope|launch|starship|astronaut|asteroid|galaxy|esa|blue origin|quantum physics|fusion)\b/],
      ['gadgets', /\b(iphone|android|pixel|samsung|apple|macbook|laptop|tablet|gpu|nvidia|amd|intel|chip|processor|camera|headset|vr|ar|smartwatch|earbuds|hardware|foldable|drone)\b/],
      ['startups', /\b(startup|funding|venture|series [abc]|raises|acquisition|acquire|ipo|billion|million|investor|founder|unicorn|fintech|saas|valuation)\b/],
      ['software', /\b(javascript|typescript|python|rust|go|linux|github|open source|developer|programming|api|cloud|docker|kubernetes|browser|update|app|windows|macos|database|web|react)\b/]
    ];

    for (const [cat, regex] of rules) {
      if (regex.test(text)) return cat;
    }
    return defaultCategory || 'software';
  }

  function estimateReadTime(text) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
    return `${Math.max(2, Math.min(8, Math.ceil(words / 40) + 2))} min read`;
  }

  function relativeTime(isoDate) {
    const ts = new Date(isoDate).getTime();
    if (Number.isNaN(ts)) return 'Recently';
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    const days = Math.floor(diffSec / 86400);
    if (days < 7) return `${days}d ago`;
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatTimestamp(ts) {
    if (!ts) return 'Never';
    return new Date(ts).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  }

  function normalizeTitleKey(title) {
    return String(title || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .slice(0, 72);
  }

  function fetchWithTimeout(url, timeoutMs = 8500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
      .finally(() => clearTimeout(timer));
  }

  function showToast(message) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    el.toastStack.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('out');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     News Fetchers (Multi-Source Autonomous Collection)
     ------------------------------------------------------------------------ */

  async function fetchRssSource(source) {
    const endpoint = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`;
    const res = await fetchWithTimeout(endpoint, 9500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items)) {
      throw new Error('Invalid RSS payload');
    }

    return data.items.slice(0, 10).map((item, idx) => {
      const title = stripHtml(item.title);
      const rawBody = item.description || item.content || '';
      const summary = truncate(stripHtml(rawBody) || `Read the latest report from ${source.name}.`, 240);
      const rawImg =
        (!isBadImageUrl(item.thumbnail) && item.thumbnail) ||
        (item.enclosure && !isBadImageUrl(item.enclosure.link) && item.enclosure.link) ||
        extractFirstImageFromHtml(item.content) ||
        extractFirstImageFromHtml(item.description);
      const tags = Array.isArray(item.categories) ? item.categories.slice(0, 4).map(stripHtml).filter(Boolean) : [];
      const category = classifyCategory(title, summary, tags, source.defaultCategory);
      const pubDate = item.pubDate ? new Date(item.pubDate.replace(' ', 'T') + (item.pubDate.includes('Z') ? '' : 'Z')) : new Date();
      const validIso = Number.isNaN(pubDate.getTime()) ? new Date().toISOString() : pubDate.toISOString();

      return {
        id: `${source.id}-${hashString(item.link || title)}`,
        title,
        summary,
        url: sanitizeUrl(item.link),
        image: sanitizeUrl(rawImg) || getFallbackImage(category, title),
        source: source.name,
        author: stripHtml(item.author || '').slice(0, 60),
        category,
        publishedAt: validIso,
        tags: tags.length ? tags : [CATEGORY_META[category].label],
        score: Math.max(40, 95 - idx * 4)
      };
    }).filter((a) => a.title && a.url);
  }

  async function fetchDevTo(source) {
    const res = await fetchWithTimeout(source.url, 8500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) throw new Error('Invalid DEV.to response');

    return items.slice(0, 12).map((item) => {
      const title = stripHtml(item.title);
      const summary = truncate(stripHtml(item.description) || 'Featured developer article from DEV Community.', 240);
      const tags = Array.isArray(item.tag_list) ? item.tag_list.slice(0, 4) : [];
      const category = classifyCategory(title, summary, tags, 'software');
      const img = (!isBadImageUrl(item.cover_image) && item.cover_image) || (!isBadImageUrl(item.social_image) && item.social_image);

      return {
        id: `devto-${item.id}`,
        title,
        summary,
        url: sanitizeUrl(item.url),
        image: sanitizeUrl(img) || getFallbackImage(category, title),
        source: source.name,
        author: item.user ? stripHtml(item.user.name) : '',
        category,
        publishedAt: item.published_at || new Date().toISOString(),
        tags: tags.length ? tags : ['Software', 'Developers'],
        score: Math.min(100, Math.round(50 + (item.positive_reactions_count || 0) / 4))
      };
    }).filter((a) => a.title && a.url);
  }

  async function fetchHackerNews(source) {
    const res = await fetchWithTimeout(source.url, 8500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const hits = Array.isArray(data.hits) ? data.hits : [];

    return hits
      .filter((h) => h.title && h.url)
      .slice(0, 12)
      .map((h) => {
        const title = stripHtml(h.title);
        const host = (() => {
          try { return new URL(h.url).hostname.replace(/^www\./, ''); } catch { return 'external site'; }
        })();
        const summary = `Trending discussion on Hacker News (${h.points || 0} points, ${h.num_comments || 0} comments). Originally published on ${host}.`;
        const category = classifyCategory(title, summary, [], 'software');
        return {
          id: `hn-${h.objectID}`,
          title,
          summary,
          url: sanitizeUrl(h.url),
          image: getFallbackImage(category, title),
          source: 'Hacker News',
          author: h.author ? `@${h.author}` : '',
          category,
          publishedAt: h.created_at || new Date().toISOString(),
          tags: [CATEGORY_META[category].label, `${h.points || 0} pts`],
          score: Math.min(100, Math.round(45 + (h.points || 0) / 6))
        };
      });
  }

  async function fetchSpaceflightNews(source) {
    const res = await fetchWithTimeout(source.url, 8500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];

    return results.map((item, idx) => {
      const title = stripHtml(item.title);
      const summary = truncate(stripHtml(item.summary), 240);
      const img = !isBadImageUrl(item.image_url) ? item.image_url : '';
      return {
        id: `snapi-${item.id}`,
        title,
        summary,
        url: sanitizeUrl(item.url),
        image: sanitizeUrl(img) || getFallbackImage('space', title),
        source: item.news_site || 'Spaceflight News',
        author: '',
        category: 'space',
        publishedAt: item.published_at || new Date().toISOString(),
        tags: ['Space', 'Science'],
        score: Math.max(50, 90 - idx * 3)
      };
    }).filter((a) => a.title && a.url);
  }

  async function fetchLocalSnapshot() {
    if (window.location.protocol === 'file:') return null;
    try {
      const res = await fetchWithTimeout(`./data/news.json?t=${Date.now()}`, 4000);
      if (!res.ok) return null;
      const data = await res.json();
      if (data && Array.isArray(data.articles) && data.articles.length > 0) {
        return data;
      }
    } catch {
      return null;
    }
    return null;
  }

  async function fetchServerlessApi() {
    if (window.location.protocol === 'file:') return null;
    try {
      const res = await fetchWithTimeout(`/api/news`, 5000);
      if (!res.ok) return null;
      const data = await res.json();
      if (data && Array.isArray(data.articles) && data.articles.length > 4) {
        return data;
      }
    } catch {
      return null;
    }
    return null;
  }

  function mergeAndDedupe(articleLists) {
    const seenUrls = new Set();
    const seenTitles = new Set();
    const merged = [];

    for (const list of articleLists) {
      for (const item of list) {
        if (!item || !item.title || !item.url) continue;
        const urlKey = item.url.replace(/\/+$/, '').toLowerCase();
        const titleKey = normalizeTitleKey(item.title);
        if (seenUrls.has(urlKey) || seenTitles.has(titleKey)) continue;
        seenUrls.add(urlKey);
        seenTitles.add(titleKey);
        merged.push(item);
      }
    }

    return merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  }

  async function syncAllNews({ manual = false } = {}) {
    if (state.syncing) return;
    state.syncing = true;
    el.syncBtn.classList.add('syncing');
    el.syncLabel.textContent = 'Syncing…';
    el.feedStatusText.textContent = 'Collecting latest global tech news…';
    el.sourcesActiveBadge.textContent = 'SYNCING';

    LIVE_SOURCES.forEach((s) => {
      state.sourceStatus[s.id] = { name: s.name, status: 'loading', count: 0 };
    });
    renderSourcesMonitor();

    const collectedBuckets = [];
    let liveSourcesSucceeded = 0;

    // 1. Try serverless proxy if hosted on Vercel/Netlify
    const serverless = await fetchServerlessApi();
    if (serverless) {
      collectedBuckets.push(serverless.articles);
      liveSourcesSucceeded = LIVE_SOURCES.length;
      LIVE_SOURCES.forEach((s) => {
        const count = serverless.articles.filter((a) => a.source.toLowerCase().includes(s.name.toLowerCase().split(' ')[0])).length;
        state.sourceStatus[s.id] = { name: s.name, status: 'online', count };
      });
    } else {
      // 2. Fetch live global sources concurrently in the browser
      const results = await Promise.allSettled(
        LIVE_SOURCES.map(async (source) => {
          let items = [];
          if (source.type === 'rss') items = await fetchRssSource(source);
          else if (source.type === 'devto') items = await fetchDevTo(source);
          else if (source.type === 'hn') items = await fetchHackerNews(source);
          else if (source.type === 'snapi') items = await fetchSpaceflightNews(source);
          return { source, items };
        })
      );

      for (let i = 0; i < results.length; i++) {
        const source = LIVE_SOURCES[i];
        const res = results[i];
        if (res.status === 'fulfilled' && res.value.items.length > 0) {
          liveSourcesSucceeded++;
          collectedBuckets.push(res.value.items);
          state.sourceStatus[source.id] = {
            name: source.name,
            status: 'online',
            count: res.value.items.length
          };
        } else {
          state.sourceStatus[source.id] = {
            name: source.name,
            status: 'error',
            count: 0
          };
        }
      }
    }

    // 3. Also merge GitHub Actions updated snapshot if available
    const snapshot = await fetchLocalSnapshot();
    if (snapshot && Array.isArray(snapshot.articles)) {
      collectedBuckets.push(snapshot.articles);
    }

    // 4. Only keep starter fallback if nothing live succeeded and cache is empty
    if (liveSourcesSucceeded > 0) {
      const merged = mergeAndDedupe(collectedBuckets);
      state.articles = merged;
      state.lastSyncAt = Date.now();
      try {
        localStorage.setItem(STORAGE_KEYS.articles, JSON.stringify(merged.slice(0, 120)));
        localStorage.setItem(STORAGE_KEYS.lastSync, String(state.lastSyncAt));
      } catch {
        // Ignore storage quota errors
      }
      el.feedStatusText.textContent = `Live: ${merged.length} stories from ${liveSourcesSucceeded} sources`;
      el.sourcesActiveBadge.textContent = `${liveSourcesSucceeded}/${LIVE_SOURCES.length} LIVE`;
      if (manual) showToast(`Synced ${merged.length} fresh tech stories!`);
    } else if (state.articles.length === 0) {
      state.articles = (snapshot && snapshot.articles) || window.ASTAMARSH_STARTER_NEWS || [];
      el.feedStatusText.textContent = 'Showing starter feed (connect online for live sync)';
      el.sourcesActiveBadge.textContent = 'OFFLINE';
      if (manual) showToast('Offline or rate-limited — showing saved stories');
    } else {
      el.feedStatusText.textContent = `Cached: ${state.articles.length} stories (will retry automatically)`;
      el.sourcesActiveBadge.textContent = 'CACHED';
      if (manual) showToast('Could not reach live feeds — kept latest cached news');
    }

    if (state.lastSyncAt) {
      el.lastUpdatedText.textContent = `Last synced: ${formatTimestamp(state.lastSyncAt)}`;
    }

    state.syncing = false;
    el.syncBtn.classList.remove('syncing');
    el.syncLabel.textContent = 'Auto-Sync';

    renderAll();
    scheduleNextRefresh();
  }

  /* ------------------------------------------------------------------------
     Filtering, Sorting & Rendering
     ------------------------------------------------------------------------ */

  function applyFilters() {
    const q = state.searchQuery.trim().toLowerCase();
    let list = state.articles.slice();

    if (state.category === 'saved') {
      list = list.filter((a) => state.bookmarks.has(a.id));
    } else if (state.category !== 'all') {
      list = list.filter((a) => a.category === state.category);
    }

    if (q) {
      list = list.filter((a) => {
        const hay = `${a.title} ${a.summary} ${a.source} ${(a.tags || []).join(' ')} ${a.category}`.toLowerCase();
        return hay.includes(q);
      });
    }

    if (state.sortBy === 'trending') {
      list.sort((a, b) => (b.score || 0) - (a.score || 0));
    } else if (state.sortBy === 'source') {
      list.sort((a, b) => a.source.localeCompare(b.source));
    } else {
      list.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    }

    state.filtered = list;
  }

  function updateCategoryCounts() {
    const counts = {
      all: state.articles.length,
      ai: 0,
      gadgets: 0,
      security: 0,
      software: 0,
      space: 0,
      startups: 0,
      saved: state.articles.filter((a) => state.bookmarks.has(a.id)).length
    };
    state.articles.forEach((a) => {
      if (counts[a.category] !== undefined) counts[a.category]++;
    });

    Object.entries(counts).forEach(([key, val]) => {
      const node = $(`count-${key}`);
      if (node) node.textContent = String(val);
    });

    const savedTotal = state.bookmarks.size;
    el.savedCount.textContent = String(savedTotal);
    el.savedCount.hidden = savedTotal === 0;
  }

  function renderTicker() {
    const items = state.articles.slice(0, 12);
    if (!items.length) return;
    const html = items.map((a) => `
      <span class="ticker-item" data-id="${escapeHtml(a.id)}">
        <span class="ticker-source">${escapeHtml(a.source)}</span>
        <span>${escapeHtml(truncate(a.title, 78))}</span>
      </span>
    `).join('');
    // Duplicate track for seamless infinite marquee
    el.tickerTrack.innerHTML = html + html;
  }

  function renderHero() {
    const showHero = state.category === 'all' && !state.searchQuery.trim() && state.filtered.length >= 3;
    el.heroSection.hidden = !showHero;
    if (!showHero) return;

    const [lead, second, third] = state.filtered;
    const leadFallback = getFallbackImage(lead.category, lead.id);
    const secondFallback = getFallbackImage(second.category, second.id);
    const thirdFallback = getFallbackImage(third.category, third.id);

    el.heroGrid.innerHTML = `
      <article class="hero-card main" data-article-id="${escapeHtml(lead.id)}" tabindex="0" role="button" aria-label="Read ${escapeHtml(lead.title)}">
        <img src="${escapeHtml(lead.image)}" alt="${escapeHtml(lead.title)}" referrerpolicy="no-referrer" data-fallback="${escapeHtml(leadFallback)}">
        <div class="hero-scrim"></div>
        <div class="hero-content">
          <div class="hero-top-row">
            <span class="featured-tag">TOP STORY</span>
            <span class="category-badge" data-cat="${escapeHtml(lead.category)}">${escapeHtml(CATEGORY_META[lead.category]?.short || 'TECH')}</span>
          </div>
          <h2 class="hero-title">${escapeHtml(lead.title)}</h2>
          <p class="hero-excerpt">${escapeHtml(lead.summary)}</p>
          <div class="hero-meta">
            <span class="hero-source">${escapeHtml(lead.source)}</span>
            <span>•</span>
            <time datetime="${escapeHtml(lead.publishedAt)}">${escapeHtml(relativeTime(lead.publishedAt))}</time>
            <span>•</span>
            <span>${escapeHtml(estimateReadTime(lead.summary))}</span>
          </div>
        </div>
      </article>

      <div class="hero-side-stack">
        ${[second, third].map((item, idx) => `
          <article class="hero-card side" data-article-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="Read ${escapeHtml(item.title)}">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" referrerpolicy="no-referrer" data-fallback="${escapeHtml(idx === 0 ? secondFallback : thirdFallback)}">
            <div class="hero-scrim"></div>
            <div class="hero-content">
              <div class="hero-top-row">
                <span class="category-badge" data-cat="${escapeHtml(item.category)}">${escapeHtml(CATEGORY_META[item.category]?.short || 'TECH')}</span>
              </div>
              <h3 class="hero-title">${escapeHtml(item.title)}</h3>
              <div class="hero-meta">
                <span class="hero-source">${escapeHtml(item.source)}</span>
                <span>•</span>
                <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(relativeTime(item.publishedAt))}</time>
              </div>
            </div>
          </article>
        `).join('')}
      </div>
    `;

    bindImageFallbacks(el.heroGrid);
  }

  function renderGrid() {
    const heroShown = !el.heroSection.hidden;
    const pool = heroShown ? state.filtered.slice(3) : state.filtered;

    // Heading text
    const catLabel = CATEGORY_META[state.category]?.label || 'All Stories';
    el.feedHeading.textContent = state.category === 'all' ? 'Latest Global Stories' : catLabel;
    el.feedSub.textContent =
      state.category === 'saved'
        ? 'Your bookmarked stories stored privately on this device'
        : `Showing ${state.filtered.length} ${state.filtered.length === 1 ? 'story' : 'stories'} automatically collected from global sources`;

    // Active filter banner
    const hasSearch = Boolean(state.searchQuery.trim());
    el.activeFilterBar.hidden = !(hasSearch || state.category !== 'all');
    if (!el.activeFilterBar.hidden) {
      const parts = [];
      if (state.category !== 'all') parts.push(`Category: ${catLabel}`);
      if (hasSearch) parts.push(`Search: “${state.searchQuery.trim()}”`);
      el.activeFilterText.textContent = `${parts.join(' • ')} (${state.filtered.length} found)`;
    }

    if (state.filtered.length === 0) {
      el.newsGrid.innerHTML = '';
      el.loadMoreWrap.hidden = true;
      el.emptyState.hidden = false;
      if (state.category === 'saved') {
        el.emptyTitle.textContent = 'No saved articles yet';
        el.emptyDesc.textContent = 'Tap the bookmark icon on any tech story to keep it here for offline reading.';
      } else {
        el.emptyTitle.textContent = 'No matching stories found';
        el.emptyDesc.textContent = 'Try another search keyword or switch back to All Stories.';
      }
      return;
    }

    el.emptyState.hidden = true;
    const slice = pool.slice(0, state.visibleCount);

    el.newsGrid.innerHTML = slice.map((item, idx) => {
      const saved = state.bookmarks.has(item.id);
      const fallback = getFallbackImage(item.category, item.id);
      return `
        <article class="news-card" data-article-id="${escapeHtml(item.id)}" style="transition-delay: ${Math.min(idx % 6, 5) * 45}ms" tabindex="0" role="button" aria-label="Open story: ${escapeHtml(item.title)}">
          <div class="card-media">
            <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer" data-fallback="${escapeHtml(fallback)}">
            <div class="card-cat-wrap">
              <span class="category-badge" data-cat="${escapeHtml(item.category)}">${escapeHtml(CATEGORY_META[item.category]?.short || 'TECH')}</span>
            </div>
            <button type="button" class="card-save-btn ${saved ? 'saved' : ''}" data-bookmark-id="${escapeHtml(item.id)}" aria-label="${saved ? 'Remove bookmark' : 'Save article'}" title="${saved ? 'Saved' : 'Save story'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"></path>
              </svg>
            </button>
          </div>

          <div class="card-body">
            <div class="card-source-row">
              <span class="source-name">${escapeHtml(item.source)}</span>
              <time datetime="${escapeHtml(item.publishedAt)}">${escapeHtml(relativeTime(item.publishedAt))}</time>
            </div>
            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            <p class="card-excerpt">${escapeHtml(item.summary)}</p>
            <div class="card-footer">
              <span>${escapeHtml(estimateReadTime(item.summary))}</span>
              <span class="read-more-link">
                Read story
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M5 12h14"></path>
                  <path d="m12 5 7 7-7 7"></path>
                </svg>
              </span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    bindImageFallbacks(el.newsGrid);
    observeCards();

    el.loadMoreWrap.hidden = pool.length <= state.visibleCount;
  }

  function renderTrending() {
    const top = state.articles
      .slice()
      .sort((a, b) => (b.score || 0) - (a.score || 0))
      .slice(0, 5);

    el.trendingList.innerHTML = top.map((item, i) => `
      <li class="trending-item" data-article-id="${escapeHtml(item.id)}" tabindex="0" role="button">
        <span class="trending-rank">0${i + 1}</span>
        <div>
          <p class="trending-title">${escapeHtml(item.title)}</p>
          <span class="trending-meta">${escapeHtml(item.source)} • ${escapeHtml(relativeTime(item.publishedAt))}</span>
        </div>
      </li>
    `).join('');
  }

  function renderSourcesMonitor() {
    el.sourcesList.innerHTML = LIVE_SOURCES.map((s) => {
      const info = state.sourceStatus[s.id] || { name: s.name, status: 'fallback', count: 0 };
      const label =
        info.status === 'online'
          ? `${info.count} items`
          : info.status === 'loading'
            ? 'syncing…'
            : 'queued';
      return `
        <li class="source-row">
          <span class="source-row-left">
            <span class="status-dot ${info.status}"></span>
            <span>${escapeHtml(s.name)}</span>
          </span>
          <span class="source-count">${escapeHtml(label)}</span>
        </li>
      `;
    }).join('');
  }

  function renderAll() {
    updateCategoryCounts();
    applyFilters();
    renderTicker();
    renderHero();
    renderGrid();
    renderTrending();
    renderSourcesMonitor();
  }

  function bindImageFallbacks(root) {
    root.querySelectorAll('img[data-fallback]').forEach((img) => {
      img.addEventListener('error', function onErr() {
        const fb = img.getAttribute('data-fallback');
        if (fb && img.src !== fb) {
          img.src = fb;
        }
        img.removeEventListener('error', onErr);
      });
    });
  }

  function observeCards() {
    const cards = el.newsGrid.querySelectorAll('.news-card');
    if (!('IntersectionObserver' in window)) {
      cards.forEach((c) => c.classList.add('is-visible'));
      return;
    }
    if (revealObserver) revealObserver.disconnect();
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -30px 0px', threshold: 0.05 }
    );
    cards.forEach((c) => revealObserver.observe(c));
  }

  /* ------------------------------------------------------------------------
     Bookmarks, Reader Modal & Sharing
     ------------------------------------------------------------------------ */

  function toggleBookmark(articleId) {
    if (!articleId) return;
    const isNowSaved = !state.bookmarks.has(articleId);
    if (isNowSaved) {
      state.bookmarks.add(articleId);
      showToast('Saved to bookmarks');
    } else {
      state.bookmarks.delete(articleId);
      showToast('Removed from bookmarks');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify([...state.bookmarks]));
    } catch {
      // Ignore storage quota errors
    }

    updateCategoryCounts();
    document.querySelectorAll(`[data-bookmark-id="${CSS.escape(articleId)}"]`).forEach((btn) => {
      btn.classList.toggle('saved', isNowSaved);
      btn.title = isNowSaved ? 'Saved' : 'Save story';
    });

    if (state.activeArticle && state.activeArticle.id === articleId) {
      el.modalBookmarkLabel.textContent = isNowSaved ? 'Saved' : 'Save';
    }
    if (state.category === 'saved') {
      applyFilters();
      renderGrid();
    }
  }

  function openReaderModal(articleId) {
    const article = state.articles.find((a) => a.id === articleId);
    if (!article) return;
    state.activeArticle = article;

    const fb = getFallbackImage(article.category, article.id);
    el.modalImage.src = article.image || fb;
    el.modalImage.alt = article.title;
    el.modalImage.onerror = () => {
      el.modalImage.onerror = null;
      el.modalImage.src = fb;
    };

    el.modalCategory.dataset.cat = article.category;
    el.modalCategory.textContent = CATEGORY_META[article.category]?.short || 'TECH';
    el.modalSource.textContent = article.source;
    el.modalTime.textContent = relativeTime(article.publishedAt);
    el.modalReadTime.textContent = estimateReadTime(article.summary);
    el.modalTitle.textContent = article.title;

    if (article.author) {
      el.modalAuthor.hidden = false;
      el.modalAuthor.textContent = `By ${article.author}`;
    } else {
      el.modalAuthor.hidden = true;
    }

    el.modalSummary.textContent = article.summary;
    el.modalTags.innerHTML = (article.tags || [])
      .slice(0, 5)
      .map((t) => `<span class="tag-chip">#${escapeHtml(t)}</span>`)
      .join('');

    el.modalOriginalLink.href = article.url;
    el.modalLinkSource.textContent = article.source;
    el.modalBookmarkLabel.textContent = state.bookmarks.has(article.id) ? 'Saved' : 'Save';

    el.readerModal.hidden = false;
    requestAnimationFrame(() => el.readerModal.classList.add('open'));
    document.body.style.overflow = 'hidden';
  }

  function closeReaderModal() {
    if (el.readerModal.hidden) return;
    el.readerModal.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(() => {
      el.readerModal.hidden = true;
      state.activeArticle = null;
    }, 260);
  }

  async function shareUrl(title, text, url) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User canceled or share unsupported; fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('Link copied to clipboard!');
    } catch {
      showToast('Share link ready: ' + url);
    }
  }

  /* ------------------------------------------------------------------------
     Theme, Auto-Refresh Timer & Events
     ------------------------------------------------------------------------ */

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'dark' ? '#07090e' : '#f4f7fb');
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {
      // ignore
    }
  }

  function scheduleNextRefresh() {
    if (refreshTimerId) clearTimeout(refreshTimerId);
    if (countdownTimerId) clearInterval(countdownTimerId);

    if (!state.refreshIntervalMs || state.refreshIntervalMs <= 0) {
      state.nextRefreshAt = null;
      el.countdownChip.textContent = 'Manual';
      return;
    }

    state.nextRefreshAt = Date.now() + state.refreshIntervalMs;
    refreshTimerId = setTimeout(() => {
      syncAllNews({ manual: false });
    }, state.refreshIntervalMs);

    const tick = () => {
      if (!state.nextRefreshAt) return;
      const rem = Math.max(0, Math.floor((state.nextRefreshAt - Date.now()) / 1000));
      const m = String(Math.floor(rem / 60)).padStart(2, '0');
      const s = String(rem % 60).padStart(2, '0');
      el.countdownChip.textContent = `${m}:${s}`;
    };
    tick();
    countdownTimerId = setInterval(tick, 1000);
  }

  function setActiveCategory(cat) {
    state.category = cat;
    state.visibleCount = 12;
    el.categoryTabs.querySelectorAll('.cat-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.category === cat);
    });
    applyFilters();
    renderHero();
    renderGrid();
  }

  function bindEvents() {
    // Scroll effects
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      el.scrollProgress.style.width = max > 0 ? `${Math.min(100, (y / max) * 100)}%` : '0%';
      el.siteHeader.classList.toggle('scrolled', y > 18);
      el.backToTopBtn.hidden = y < 520;
    }, { passive: true });

    el.backToTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Theme toggle
    el.themeToggleBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme');
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    // Manual sync
    el.syncBtn.addEventListener('click', () => syncAllNews({ manual: true }));

    // Saved filter shortcut button
    el.savedToggleBtn.addEventListener('click', () => {
      setActiveCategory(state.category === 'saved' ? 'all' : 'saved');
      el.feedHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Category tabs
    el.categoryTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('.cat-pill');
      if (!btn) return;
      setActiveCategory(btn.dataset.category);
    });

    // Footer category shortcuts
    document.querySelectorAll('.footer-cat').forEach((btn) => {
      btn.addEventListener('click', () => {
        setActiveCategory(btn.dataset.category);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Search
    el.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value;
      state.visibleCount = 12;
      applyFilters();
      renderHero();
      renderGrid();
    });

    // Sort
    el.sortSelect.addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      applyFilters();
      renderHero();
      renderGrid();
    });

    // Auto-refresh interval
    el.refreshInterval.addEventListener('change', (e) => {
      state.refreshIntervalMs = Number(e.target.value);
      try {
        localStorage.setItem(STORAGE_KEYS.interval, String(state.refreshIntervalMs));
      } catch {
        // ignore
      }
      scheduleNextRefresh();
      showToast(state.refreshIntervalMs > 0 ? 'Auto-collection updated' : 'Switched to manual refresh');
    });

    // Reset filters
    el.clearFilterBtn.addEventListener('click', () => {
      state.searchQuery = '';
      el.searchInput.value = '';
      setActiveCategory('all');
    });

    el.emptyResetBtn.addEventListener('click', () => {
      state.searchQuery = '';
      el.searchInput.value = '';
      setActiveCategory('all');
    });

    // Load more
    el.loadMoreBtn.addEventListener('click', () => {
      state.visibleCount += 9;
      renderGrid();
    });

    // Share site buttons
    el.shareSiteBtn.addEventListener('click', () => {
      shareUrl('AstaMarsh Tech', 'Live global technology news, AI updates, gadgets, and space discoveries.', window.location.href);
    });
    el.copySiteLinkBtn.addEventListener('click', () => {
      shareUrl('AstaMarsh Tech', 'Check out AstaMarsh Tech for live global tech news!', window.location.href);
    });

    // Delegated article clicks & bookmark clicks
    document.addEventListener('click', (e) => {
      const bmBtn = e.target.closest('[data-bookmark-id]');
      if (bmBtn) {
        e.stopPropagation();
        toggleBookmark(bmBtn.dataset.bookmarkId);
        return;
      }

      const card = e.target.closest('[data-article-id]');
      if (card) {
        openReaderModal(card.dataset.articleId);
        return;
      }

      const tickerItem = e.target.closest('.ticker-item[data-id]');
      if (tickerItem) {
        openReaderModal(tickerItem.dataset.id);
      }
    });

    // Keyboard support for article cards
    document.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-article-id]')) {
        e.preventDefault();
        openReaderModal(e.target.dataset.articleId);
        return;
      }
      if (e.key === 'Escape') {
        closeReaderModal();
        return;
      }
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        el.searchInput.focus();
      } else if (e.key === 'r' || e.key === 'R') {
        syncAllNews({ manual: true });
      }
    });

    // Modal controls
    el.modalCloseBtn.addEventListener('click', closeReaderModal);
    el.readerModal.addEventListener('click', (e) => {
      if (e.target === el.readerModal) closeReaderModal();
    });
    el.modalBookmarkBtn.addEventListener('click', () => {
      if (state.activeArticle) toggleBookmark(state.activeArticle.id);
    });

    document.querySelectorAll('.share-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.activeArticle) return;
        const { title, url } = state.activeArticle;
        const kind = btn.dataset.share;
        const text = `${title} — via AstaMarsh Tech`;
        if (kind === 'copy') {
          shareUrl(title, text, url);
        } else if (kind === 'whatsapp') {
          window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener,noreferrer');
        } else if (kind === 'x') {
          window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
        } else if (kind === 'linkedin') {
          window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank', 'noopener,noreferrer');
        }
      });
    });

    // PWA install prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      el.installAppBtn.hidden = false;
    });
    el.installAppBtn.addEventListener('click', async () => {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      await state.deferredInstallPrompt.userChoice;
      state.deferredInstallPrompt = null;
      el.installAppBtn.hidden = true;
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */

  function init() {
    el.footerYear.textContent = String(new Date().getFullYear());

    // Restore theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
    applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark');

    // Restore bookmarks
    const savedBm = safeJsonParse(localStorage.getItem(STORAGE_KEYS.bookmarks), []);
    if (Array.isArray(savedBm)) state.bookmarks = new Set(savedBm);

    // Restore refresh interval
    const savedInterval = localStorage.getItem(STORAGE_KEYS.interval);
    if (savedInterval !== null && !Number.isNaN(Number(savedInterval))) {
      state.refreshIntervalMs = Number(savedInterval);
      el.refreshInterval.value = savedInterval;
    }

    // URL query category support (?category=ai)
    const params = new URLSearchParams(window.location.search);
    const initialCat = params.get('category');
    if (initialCat && CATEGORY_META[initialCat]) {
      state.category = initialCat;
      el.categoryTabs.querySelectorAll('.cat-pill').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.category === initialCat);
      });
    }

    // Load cached or starter stories instantly so there is zero blank flash
    const cached = safeJsonParse(localStorage.getItem(STORAGE_KEYS.articles), null);
    const cachedTs = Number(localStorage.getItem(STORAGE_KEYS.lastSync) || 0);
    if (Array.isArray(cached) && cached.length > 0) {
      state.articles = cached;
      state.lastSyncAt = cachedTs || null;
      if (state.lastSyncAt) {
        el.lastUpdatedText.textContent = `Last synced: ${formatTimestamp(state.lastSyncAt)}`;
      }
      renderAll();
    } else if (Array.isArray(window.ASTAMARSH_STARTER_NEWS)) {
      state.articles = window.ASTAMARSH_STARTER_NEWS;
      renderAll();
    }

    bindEvents();

    // Register service worker when served over http(s)
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Trigger live autonomous news collection immediately
    syncAllNews({ manual: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
