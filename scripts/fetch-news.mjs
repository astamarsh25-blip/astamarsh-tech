/**
 * AstaMarsh Tech — Autonomous News Collector (Zero Dependencies, Node 18+)
 * Fetches global RSS/Atom feeds + public tech APIs, extracts real images,
 * categorizes stories, deduplicates, and writes data/news.json + updates sitemap.xml.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const FALLBACK_IMAGES = {
  ai: 'https://images.unsplash.com/photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=1200&q=80',
  gadgets: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
  security: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
  software: 'https://images.unsplash.com/photo-1661877737564-3dfd7282efcb?auto=format&fit=crop&w=1200&q=80',
  space: 'https://images.unsplash.com/photo-1457364887197-9150188c107b?auto=format&fit=crop&w=1200&q=80',
  startups: 'https://images.unsplash.com/photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=1200&q=80'
};

const RSS_FEEDS = [
  { id: 'techcrunch', name: 'TechCrunch', url: 'https://techcrunch.com/feed/', defaultCategory: 'startups' },
  { id: 'theverge', name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', defaultCategory: 'gadgets' },
  { id: 'arstechnica', name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', defaultCategory: 'software' },
  { id: 'wired', name: 'Wired', url: 'https://www.wired.com/feed/rss', defaultCategory: 'ai' },
  { id: 'bbc', name: 'BBC Tech', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', defaultCategory: 'gadgets' },
  { id: 'mittr', name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/', defaultCategory: 'ai' }
];

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripTags(html = '') {
  return decodeEntities(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function truncate(text = '', max = 240) {
  return text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text;
}

function hash(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function getTag(block, tagName) {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeEntities(m[1]).trim() : '';
}

function extractImage(block) {
  const mediaMatch =
    block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+type=["']image\/[^"']*["'][^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+url=["']([^"']+\.(?:jpg|jpeg|png|webp)[^"']*)["']/i) ||
    decodeEntities(block).match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  const url = mediaMatch ? mediaMatch[1].replace(/&amp;/g, '&') : '';
  if (!url || /pixel|1x1|feedburner|doubleclick|gravatar/i.test(url)) return '';
  return url;
}

function classify(title, summary, defaultCategory) {
  const text = `${title} ${summary}`.toLowerCase();
  const rules = [
    ['ai', /\b(ai|artificial intelligence|llm|gpt|gemini|claude|openai|anthropic|deepmind|neural|machine learning|robot|robotics)\b/],
    ['security', /\b(cyber|security|hack|breach|ransomware|malware|vulnerability|zero-day|patch|privacy|encryption|exploit)\b/],
    ['space', /\b(space|nasa|spacex|rocket|orbit|satellite|moon|mars|telescope|launch|starship|astronaut|esa)\b/],
    ['gadgets', /\b(iphone|android|pixel|samsung|apple|macbook|laptop|gpu|nvidia|amd|intel|chip|processor|camera|headset|vr|ar)\b/],
    ['startups', /\b(startup|funding|venture|series [abc]|raises|acquisition|ipo|billion|million|investor|founder|unicorn)\b/],
    ['software', /\b(javascript|typescript|python|rust|linux|github|open source|developer|programming|api|cloud|browser|windows|macos|web)\b/]
  ];
  for (const [cat, re] of rules) {
    if (re.test(text)) return cat;
  }
  return defaultCategory || 'software';
}

function parseRssXml(xml, source) {
  const items = [];
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];

  for (const [idx, block] of blocks.slice(0, 12).entries()) {
    const title = stripTags(getTag(block, 'title'));
    let link = getTag(block, 'link');
    if (!link) {
      const atomLink = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (atomLink) link = decodeEntities(atomLink[1]);
    }
    link = stripTags(link);

    const rawDesc =
      getTag(block, 'description') ||
      getTag(block, 'summary') ||
      getTag(block, 'content:encoded') ||
      getTag(block, 'content');
    const summary = truncate(stripTags(rawDesc) || `Latest report from ${source.name}.`, 240);
    const pubRaw = getTag(block, 'pubDate') || getTag(block, 'published') || getTag(block, 'updated');
    const parsedDate = pubRaw ? new Date(pubRaw) : new Date();
    const publishedAt = Number.isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();
    const author = stripTags(getTag(block, 'dc:creator') || getTag(block, 'author'));
    const category = classify(title, summary, source.defaultCategory);
    const image = extractImage(block) || FALLBACK_IMAGES[category];

    if (!title || !/^https?:\/\//.test(link)) continue;
    items.push({
      id: `${source.id}-${hash(link)}`,
      title,
      summary,
      url: link,
      image,
      source: source.name,
      author: author.slice(0, 60),
      category,
      publishedAt,
      tags: [category.toUpperCase()],
      score: Math.max(40, 96 - idx * 4)
    });
  }
  return items;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AstaMarshTech-Bot/1.0 (+https://github.com)' },
    signal: AbortSignal.timeout(12000)
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function collectAll() {
  const buckets = [];

  // RSS/Atom feeds
  const rssResults = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: { 'User-Agent': 'AstaMarshTech-Bot/1.0' },
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) throw new Error(`${feed.name}: HTTP ${res.status}`);
      const xml = await res.text();
      return parseRssXml(xml, feed);
    })
  );
  for (const r of rssResults) {
    if (r.status === 'fulfilled') buckets.push(r.value);
    else console.warn('RSS feed skipped:', r.reason?.message);
  }

  // DEV.to API
  try {
    const devItems = await fetchJson('https://dev.to/api/articles?top=3&per_page=14');
    buckets.push(
      devItems.map((item) => {
        const title = stripTags(item.title);
        const summary = truncate(stripTags(item.description || 'Featured developer write-up.'), 240);
        const category = classify(title, summary, 'software');
        return {
          id: `devto-${item.id}`,
          title,
          summary,
          url: item.url,
          image: item.cover_image || item.social_image || FALLBACK_IMAGES[category],
          source: 'DEV Community',
          author: item.user?.name || '',
          category,
          publishedAt: item.published_at || new Date().toISOString(),
          tags: (item.tag_list || []).slice(0, 4),
          score: Math.min(100, Math.round(50 + (item.positive_reactions_count || 0) / 4))
        };
      })
    );
  } catch (err) {
    console.warn('DEV.to skipped:', err.message);
  }

  // Hacker News Algolia API
  try {
    const hn = await fetchJson('https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=14');
    buckets.push(
      (hn.hits || [])
        .filter((h) => h.title && h.url)
        .map((h) => {
          const title = stripTags(h.title);
          const category = classify(title, '', 'software');
          return {
            id: `hn-${h.objectID}`,
            title,
            summary: `Trending on Hacker News (${h.points || 0} points, ${h.num_comments || 0} comments).`,
            url: h.url,
            image: FALLBACK_IMAGES[category],
            source: 'Hacker News',
            author: h.author ? `@${h.author}` : '',
            category,
            publishedAt: h.created_at || new Date().toISOString(),
            tags: [category.toUpperCase(), `${h.points || 0} pts`],
            score: Math.min(100, Math.round(45 + (h.points || 0) / 6))
          };
        })
    );
  } catch (err) {
    console.warn('Hacker News skipped:', err.message);
  }

  // Spaceflight News API v4
  try {
    const sn = await fetchJson('https://api.spaceflightnewsapi.net/v4/articles/?limit=10');
    buckets.push(
      (sn.results || []).map((item, idx) => ({
        id: `snapi-${item.id}`,
        title: stripTags(item.title),
        summary: truncate(stripTags(item.summary), 240),
        url: item.url,
        image: item.image_url || FALLBACK_IMAGES.space,
        source: item.news_site || 'Spaceflight News',
        author: '',
        category: 'space',
        publishedAt: item.published_at || new Date().toISOString(),
        tags: ['Space', 'Science'],
        score: Math.max(50, 90 - idx * 3)
      }))
    );
  } catch (err) {
    console.warn('Spaceflight News skipped:', err.message);
  }

  // Deduplicate & sort newest first
  const seenUrl = new Set();
  const seenTitle = new Set();
  const merged = [];

  for (const list of buckets) {
    for (const item of list) {
      if (!item?.title || !item?.url) continue;
      const uKey = item.url.replace(/\/+$/, '').toLowerCase();
      const tKey = item.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 72);
      if (seenUrl.has(uKey) || seenTitle.has(tKey)) continue;
      seenUrl.add(uKey);
      seenTitle.add(tKey);
      merged.push(item);
    }
  }

  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return merged.slice(0, 100);
}

async function main() {
  const articles = await collectAll();
  if (articles.length < 5) {
    console.error(`Only ${articles.length} articles fetched; keeping previous news.json.`);
    process.exit(1);
  }

  const outPath = path.join(ROOT, 'data', 'news.json');
  const payload = {
    generatedAt: new Date().toISOString(),
    source: 'github-actions-auto-collector',
    count: articles.length,
    articles
  };
  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(`Updated ${outPath} with ${articles.length} global tech stories.`);

  // Keep sitemap <lastmod> fresh for Google crawlers
  const sitemapPath = path.join(ROOT, 'sitemap.xml');
  try {
    const today = new Date().toISOString().slice(0, 10);
    const sitemap = await fs.readFile(sitemapPath, 'utf8');
    const updated = sitemap.replace(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g, `<lastmod>${today}</lastmod>`);
    await fs.writeFile(sitemapPath, updated, 'utf8');
  } catch (err) {
    console.warn('Could not update sitemap.xml:', err.message);
  }
}

main();
