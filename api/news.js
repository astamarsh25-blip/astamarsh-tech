/**
 * Optional Vercel Serverless Function — /api/news
 * Serves freshly aggregated global tech news with CDN caching and zero CORS issues.
 */

const RSS_FEEDS = [
  { id: 'techcrunch', name: 'TechCrunch', url: 'https://techcrunch.com/feed/', defaultCategory: 'startups' },
  { id: 'theverge', name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml', defaultCategory: 'gadgets' },
  { id: 'arstechnica', name: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index', defaultCategory: 'software' },
  { id: 'wired', name: 'Wired', url: 'https://www.wired.com/feed/rss', defaultCategory: 'ai' },
  { id: 'bbc', name: 'BBC Tech', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml', defaultCategory: 'gadgets' },
  { id: 'mittr', name: 'MIT Tech Review', url: 'https://www.technologyreview.com/feed/', defaultCategory: 'ai' }
];

const FALLBACK_IMAGES = {
  ai: 'https://images.unsplash.com/photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=1200&q=80',
  gadgets: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
  security: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
  software: 'https://images.unsplash.com/photo-1661877737564-3dfd7282efcb?auto=format&fit=crop&w=1200&q=80',
  space: 'https://images.unsplash.com/photo-1457364887197-9150188c107b?auto=format&fit=crop&w=1200&q=80',
  startups: 'https://images.unsplash.com/photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=1200&q=80'
};

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'");
}

function stripTags(str = '') {
  return decodeEntities(str).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function getTag(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? decodeEntities(m[1]).trim() : '';
}

function extractImage(block) {
  const m =
    block.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i) ||
    block.match(/<enclosure[^>]+type=["']image\/[^"']*["'][^>]+url=["']([^"']+)["']/i) ||
    decodeEntities(block).match(/<img[^>]+src=["'](https?:\/\/[^"']+)["']/i);
  const url = m ? m[1].replace(/&amp;/g, '&') : '';
  return url && !/pixel|1x1|feedburner|doubleclick/i.test(url) ? url : '';
}

function classify(text, fallback) {
  const t = text.toLowerCase();
  if (/\b(ai|llm|gpt|gemini|claude|openai|anthropic|robot|neural|machine learning)\b/.test(t)) return 'ai';
  if (/\b(cyber|security|hack|breach|ransomware|malware|vulnerability|privacy|encryption)\b/.test(t)) return 'security';
  if (/\b(space|nasa|spacex|rocket|orbit|satellite|moon|mars|telescope|launch)\b/.test(t)) return 'space';
  if (/\b(iphone|android|pixel|samsung|apple|macbook|laptop|gpu|nvidia|chip|processor|vr|ar)\b/.test(t)) return 'gadgets';
  if (/\b(startup|funding|venture|series [abc]|raises|acquire|ipo|investor|founder)\b/.test(t)) return 'startups';
  return fallback || 'software';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=1800');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const r = await fetch(feed.url, { headers: { 'User-Agent': 'AstaMarshTech/1.0' }, signal: AbortSignal.timeout(7000) });
      const xml = await r.text();
      const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
      return blocks.slice(0, 10).map((b, i) => {
        const title = stripTags(getTag(b, 'title'));
        let url = stripTags(getTag(b, 'link'));
        if (!url) {
          const al = b.match(/<link[^>]+href=["']([^"']+)["']/i);
          if (al) url = decodeEntities(al[1]);
        }
        const summary = stripTags(getTag(b, 'description') || getTag(b, 'summary') || getTag(b, 'content')).slice(0, 240);
        const category = classify(`${title} ${summary}`, feed.defaultCategory);
        const dateRaw = getTag(b, 'pubDate') || getTag(b, 'published') || getTag(b, 'updated');
        const dt = dateRaw ? new Date(dateRaw) : new Date();
        return {
          id: `${feed.id}-${encodeURIComponent(url).slice(-18)}-${i}`,
          title,
          summary: summary || `Read full report on ${feed.name}.`,
          url,
          image: extractImage(b) || FALLBACK_IMAGES[category],
          source: feed.name,
          author: stripTags(getTag(b, 'dc:creator') || getTag(b, 'author')).slice(0, 60),
          category,
          publishedAt: Number.isNaN(dt.getTime()) ? new Date().toISOString() : dt.toISOString(),
          tags: [category.toUpperCase()],
          score: Math.max(40, 95 - i * 4)
        };
      }).filter((a) => a.title && /^https?:\/\//.test(a.url));
    })
  );

  const articles = results
    .filter((r) => r.status === 'fulfilled')
    .flatMap((r) => r.value)
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
    .slice(0, 80);

  res.status(200).json({ generatedAt: new Date().toISOString(), articles });
}
