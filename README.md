# AstaMarsh Tech — Autonomous World Tech News Website

**AstaMarsh Tech** is a modern, responsive, SEO-ready technology news website that **automatically collects live world tech news and real images** from trusted global publications:

- **TechCrunch** (Startups & Venture)
- **The Verge** (Gadgets & Consumer Tech)
- **Ars Technica** (Hardware, Science & Engineering)
- **Wired** (AI, Culture & Security)
- **BBC Technology** (Global Tech News)
- **MIT Technology Review** (AI & Frontier Research)
- **DEV Community** (Software & Open Source)
- **Hacker News** (Trending Engineering Discussions)
- **Spaceflight News API v4** (Space & Aerospace)

---

## Features Built In
- **Autonomous Auto-Collection**: Pulls fresh world tech news automatically in the browser (every 5 / 10 / 30 min) **plus** includes a scheduled **GitHub Actions** bot (`.github/workflows/update-news.yml`) that refreshes `data/news.json` and `sitemap.xml` every hour on its own.
- **Real Images with Smart Fallback**: Extracts real article photography directly from RSS feeds and APIs, and gracefully falls back to verified Unsplash tech photos if a feed item omits an image or fails to load.
- **Modern Design & Smooth Transitions**: Dark Obsidian & crisp Light themes, live breaking-news ticker, glassmorphic sticky header, bento hero layout, staggered scroll reveals, shimmer skeletons, interactive reader modal, and bookmarking.
- **Share & Install Ready (PWA)**: Native share button (Copy Link, WhatsApp, X, LinkedIn), mobile-friendly responsive layout, and installable on Android/iOS/Desktop home screens.
- **SEO Configured**: Semantic HTML5, meta descriptions, Open Graph/Twitter cards, `NewsMediaOrganization` JSON-LD schema, `robots.txt`, and `sitemap.xml`.

---

## How to Open It Right Now
Simply double-click **`index.html`** in the `AstaMarsh-Tech` folder to open it in any browser (Chrome, Edge, Firefox, Safari).

---

## How to Put AstaMarsh Tech Live Worldwide (Free!)

### Option 1: GitHub Pages + Hourly Auto-Updater (Recommended)
1. Create a free account at [github.com](https://github.com) and create a new **Public** repository named `astamarsh-tech`.
2. Upload all files inside this `AstaMarsh-Tech` folder to the repository (including the `.github` folder!).
3. In your repository, go to **Settings → Pages → Build and deployment → Source: Deploy from a branch**, pick `main` and `/ (root)`, and click **Save**.
4. Go to **Actions → Auto-Update World Tech News → Enable workflows** (and click **Run workflow** once to test). From then on, GitHub automatically collects fresh global tech news every hour!
5. Your live worldwide link will be: `https://<your-username>.github.io/astamarsh-tech/` — share it with friends anywhere on Earth!

### Option 2: Vercel (Zero-Config + Built-In `/api/news` Server Proxy)
1. Go to [vercel.com](https://vercel.com), sign in with GitHub, and click **Add New → Project**.
2. Import your `astamarsh-tech` repository and click **Deploy**.
3. Vercel automatically activates `api/news.js`, giving you lightning-fast, CORS-free server-side RSS aggregation!

### Option 3: Netlify Drop (Fastest, 30 Seconds)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop the `AstaMarsh-Tech` folder into the browser window.
3. You immediately get a public shareable `https://....netlify.app` link!

---

## How to Make People Find "AstaMarsh Tech" on Google
Search engines do not automatically discover brand-new websites until you submit them once:

1. **Replace the placeholder domain** `https://astamarshtech.example/` inside `robots.txt` and `sitemap.xml` with your actual live URL (or your custom domain like `https://astamarshtech.com/`).
2. Go to **[Google Search Console](https://search.google.com/search-console/)** and add your live website URL as a property.
3. Verify ownership (using the HTML tag or DNS record Google provides).
4. Open **Sitemaps**, enter `sitemap.xml`, and click **Submit**.
5. Use **URL Inspection → Request Indexing** for your homepage.

Once indexed (usually within a few days to a couple of weeks, and stronger with a custom domain like `astamarshtech.com`), anyone searching **"AstaMarsh Tech"** on Google will find and open your site!
