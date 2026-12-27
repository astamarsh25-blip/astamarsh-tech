/**
 * AstaMarsh Tech — Verified Fallback Imagery & Starter Dispatch
 * Ensures instant visual rendering offline or over file:// before live RSS/API sync completes.
 * All image URLs are verified free Unsplash photography.
 */
window.ASTAMARSH_FALLBACK_IMAGES = {
  ai: [
    'https://images.unsplash.com/photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1683120966127-14162cdd0935?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80'
  ],
  gadgets: [
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=1200&q=80'
  ],
  security: [
    'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1740363268539-cd9093c3b5d1?auto=format&fit=crop&w=1200&q=80'
  ],
  software: [
    'https://images.unsplash.com/photo-1661877737564-3dfd7282efcb?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1661878265739-da90bc1af051?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1581094289810-adf5d25690e3?auto=format&fit=crop&w=1200&q=80'
  ],
  space: [
    'https://images.unsplash.com/photo-1457364887197-9150188c107b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1516849677043-ef67c9557e16?auto=format&fit=crop&w=1200&q=80'
  ],
  startups: [
    'https://images.unsplash.com/photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1608222351212-18fe0ec7b13b?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1581094289810-adf5d25690e3?auto=format&fit=crop&w=1200&q=80'
  ]
};

window.ASTAMARSH_STARTER_NEWS = [
  {
    id: 'starter-ai-1',
    title: 'Explore the Latest Artificial Intelligence Breakthroughs Across MIT Technology Review',
    summary: 'Live coverage of frontier AI models, multimodal reasoning, robotics research, and real-world deployment stories from around the globe. Connect online to pull the newest headlines automatically.',
    url: 'https://www.technologyreview.com/topic/artificial-intelligence/',
    image: 'https://images.unsplash.com/photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=1200&q=80',
    source: 'MIT Technology Review',
    author: 'AstaMarsh Starter Feed',
    category: 'ai',
    publishedAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
    tags: ['AI', 'Research', 'Models'],
    score: 98
  },
  {
    id: 'starter-space-1',
    title: 'Global Orbital Launches, Deep-Space Telescopes & Commercial Rocketry Updates',
    summary: 'Track upcoming satellite missions, reusable launch milestones, and aerospace engineering breakthroughs updated continuously from live spaceflight feeds.',
    url: 'https://arstechnica.com/space/',
    image: 'https://images.unsplash.com/photo-1457364887197-9150188c107b?auto=format&fit=crop&w=1200&q=80',
    source: 'Ars Technica',
    author: 'AstaMarsh Starter Feed',
    category: 'space',
    publishedAt: new Date(Date.now() - 42 * 60 * 1000).toISOString(),
    tags: ['Space', 'Rockets', 'Science'],
    score: 92
  },
  {
    id: 'starter-gadgets-1',
    title: 'Next-Gen Smartphones, Laptops & Custom Silicon Benchmarks at a Glance',
    summary: 'In-depth hardware announcements, display innovations, battery architecture improvements, and consumer electronics launches curated from leading tech desks.',
    url: 'https://www.theverge.com/tech',
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=1200&q=80',
    source: 'The Verge',
    author: 'AstaMarsh Starter Feed',
    category: 'gadgets',
    publishedAt: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
    tags: ['Hardware', 'Mobile', 'Silicon'],
    score: 89
  },
  {
    id: 'starter-security-1',
    title: 'Cybersecurity Advisories, Zero-Day Patches & Digital Privacy Standards',
    summary: 'Stay informed on major software security updates, encryption standards like WPA3 and post-quantum cryptography, and defensive engineering best practices.',
    url: 'https://www.wired.com/category/security/',
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
    source: 'Wired Security',
    author: 'AstaMarsh Starter Feed',
    category: 'security',
    publishedAt: new Date(Date.now() - 120 * 60 * 1000).toISOString(),
    tags: ['Security', 'Privacy', 'Encryption'],
    score: 86
  },
  {
    id: 'starter-software-1',
    title: 'Developer Ecosystem: Open-Source Releases, Web Frameworks & Cloud Tooling',
    summary: 'Discover trending engineering write-ups, programming language releases, and architecture deep dives sourced directly from Hacker News and DEV Community.',
    url: 'https://dev.to/',
    image: 'https://images.unsplash.com/photo-1661877737564-3dfd7282efcb?auto=format&fit=crop&w=1200&q=80',
    source: 'DEV Community',
    author: 'AstaMarsh Starter Feed',
    category: 'software',
    publishedAt: new Date(Date.now() - 165 * 60 * 1000).toISOString(),
    tags: ['Software', 'Open Source', 'Web'],
    score: 84
  },
  {
    id: 'starter-startups-1',
    title: 'Global Startup Funding, Founder Launches & Cloud Infrastructure News',
    summary: 'Follow venture capital rounds, emerging deep-tech companies, and enterprise cloud expansions across Silicon Valley, Europe, and Asia.',
    url: 'https://techcrunch.com/category/startups/',
    image: 'https://images.unsplash.com/photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=1200&q=80',
    source: 'TechCrunch',
    author: 'AstaMarsh Starter Feed',
    category: 'startups',
    publishedAt: new Date(Date.now() - 210 * 60 * 1000).toISOString(),
    tags: ['Startups', 'Cloud', 'Venture'],
    score: 80
  },
  {
    id: 'starter-ai-2',
    title: 'Humanoid Robotics & Autonomous Systems Move From Labs to Real Factories',
    summary: 'Coverage of embodied AI, sensor fusion, actuator engineering, and industrial automation partnerships reshaping global manufacturing.',
    url: 'https://www.bbc.com/news/technology',
    image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
    source: 'BBC Technology',
    author: 'AstaMarsh Starter Feed',
    category: 'ai',
    publishedAt: new Date(Date.now() - 260 * 60 * 1000).toISOString(),
    tags: ['Robotics', 'Automation', 'AI'],
    score: 78
  },
  {
    id: 'starter-gadgets-2',
    title: 'Semiconductor Packaging & Next-Era Chip Manufacturing Roadmaps',
    summary: 'How leading foundries and chip designers are balancing nanometer scaling, thermal efficiency, and dedicated neural accelerator cores.',
    url: 'https://arstechnica.com/gadgets/',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
    source: 'Ars Technica',
    author: 'AstaMarsh Starter Feed',
    category: 'gadgets',
    publishedAt: new Date(Date.now() - 320 * 60 * 1000).toISOString(),
    tags: ['Chips', 'Hardware', 'Semiconductors'],
    score: 75
  },
  {
    id: 'starter-space-2',
    title: 'Commercial Spaceflight Reusability & High-Bandwidth Satellite Networks',
    summary: 'New milestones in booster landings, low-Earth-orbit connectivity constellations, and next-generation spacecraft telemetry systems.',
    url: 'https://news.ycombinator.com/',
    image: 'https://images.unsplash.com/photo-1516849677043-ef67c9557e16?auto=format&fit=crop&w=1200&q=80',
    source: 'Hacker News',
    author: 'AstaMarsh Starter Feed',
    category: 'space',
    publishedAt: new Date(Date.now() - 380 * 60 * 1000).toISOString(),
    tags: ['Aerospace', 'Satellites', 'Engineering'],
    score: 72
  }
];
