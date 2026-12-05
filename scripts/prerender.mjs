// Runs after `vite build`: writes static HTML for the blog routes only (dist/blog/ and dist/blog/<slug>/), with
// per-page head tags, and adds the blog URLs to dist/sitemap.xml. Every other route stays a client-rendered SPA page.
// Any error (a bad post file, a missing image, a template change) exits non-zero, so the build fails.
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
// JSON inside <script>: escape "<" so publisher text can never close the tag.
const jsonLd = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`

// The homepage's own head tags in index.html (title, description, canonical, og:, twitter:...) and its no-JS
// <noscript> block with a homepage <h1>. Blog pages drop them and write their own.
const HOMEPAGE_ONLY = [
  /<title>[\s\S]*?<\/title>\s*/g,
  /<meta\s[^>]*?(?:name|property)="(?:description|keywords|robots|og:[^"]+|twitter:[^"]+)"[^>]*>\s*/g,
  /<link\s[^>]*?rel="(?:canonical|alternate)"[^>]*>\s*/g,
  /<noscript>[\s\S]*?<\/noscript>\s*/g,
]

function pageTemplate(html) {
  for (const re of HOMEPAGE_ONLY) {
    const out = html.replace(re, '')
    if (out === html) throw new Error(`dist/index.html no longer matches ${re}; update scripts/prerender.mjs`)
    html = out
  }
  if (!html.includes('<div id="root"></div>') || !html.includes('</head>')) {
    throw new Error('dist/index.html is missing <div id="root"></div> or </head>')
  }
  return html
}

const vite = await createServer({ root, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })

try {
  const { render, blogPosts, postPath, SITE, PAGES } = await vite.ssrLoadModule('/src/entry-server.jsx')
  const template = pageTemplate(await readFile(path.join(dist, 'index.html'), 'utf8'))
  const abs = (p) => `${SITE.url}${p}`
  const org = {
    '@type': 'Organization',
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    url: `${SITE.url}/`,
    logo: { '@type': 'ImageObject', url: abs('/logo.png') },
  }

  // Same tag set and title rule as src/hooks/usePageMeta.js, so the head does not change when the page hydrates.
  const headTags = ({ title, description, keywords, urlPath, image, imageAlt, type, noindex, extra = [] }) => {
    const fullTitle = title.includes(SITE.name) ? title : `${title} | ${SITE.name}`
    const url = abs(urlPath)
    const img = abs(image)
    const meta = (attr, key, value) => `<meta ${attr}="${key}" content="${esc(value)}" />`
    return [
      `<title>${esc(fullTitle)}</title>`,
      meta('name', 'description', description),
      meta('name', 'keywords', keywords),
      meta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'),
      `<link rel="canonical" href="${esc(url)}" />`,
      `<link rel="alternate" hreflang="en-AE" href="${esc(url)}" />`,
      `<link rel="alternate" hreflang="en" href="${esc(url)}" />`,
      `<link rel="alternate" hreflang="x-default" href="${esc(abs('/'))}" />`,
      meta('property', 'og:type', type),
      meta('property', 'og:site_name', SITE.name),
      meta('property', 'og:locale', SITE.locale),
      meta('property', 'og:title', fullTitle),
      meta('property', 'og:description', description),
      meta('property', 'og:url', url),
      meta('property', 'og:image', img),
      meta('property', 'og:image:secure_url', img),
      meta('property', 'og:image:alt', imageAlt),
      meta('name', 'twitter:card', 'summary_large_image'),
      meta('name', 'twitter:title', fullTitle),
      meta('name', 'twitter:description', description),
      meta('name', 'twitter:image', img),
      meta('name', 'twitter:image:alt', imageAlt),
      ...extra,
    ].join('\n    ')
  }

  const writePage = async (urlPath, head) => {
    const appHtml = render(urlPath)
    // A route that renders no <h1> means the page is broken (e.g. unknown slug): never publish it.
    if (!appHtml.includes('<h1')) throw new Error(`prerender ${urlPath}: rendered page has no <h1>`)
    const html = template
      .replace('</head>', `    ${head}\n  </head>`)
      .replace('<div id="root"></div>', () => `<div id="root">${appHtml}</div>`)
    const file = path.join(dist, urlPath, 'index.html')
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, html)
    console.log(`prerendered ${urlPath}`)
  }

  // /blog/ always exists (empty state, noindex until the first post), so the deploy check finds dist/blog.
  await writePage(
    '/blog/',
    headTags({
      ...PAGES.blog,
      urlPath: '/blog/',
      image: PAGES.blog.ogImage,
      imageAlt: `${SITE.name}, rooftop restaurant with Dubai Creek views in ${SITE.area}, Bur Dubai`,
      type: 'website',
      noindex: blogPosts.length === 0,
    }),
  )

  for (const post of blogPosts) {
    // Vite copied public/ into dist/: a post whose photo is missing would ship a broken image.
    if (!existsSync(path.join(dist, post.image))) {
      throw new Error(`content/blog/${post.slug}.json: image ${post.image} not found under public/`)
    }
    const urlPath = postPath(post)
    await writePage(
      urlPath,
      headTags({
        title: post.title,
        description: post.description,
        keywords: post.keywords.join(', '),
        urlPath,
        image: post.image,
        imageAlt: post.imageAlt,
        type: 'article',
        extra: [
          `<meta property="article:published_time" content="${esc(post.datePublished)}" />`,
          jsonLd({
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: post.title,
            description: post.description,
            datePublished: post.datePublished,
            image: abs(post.image),
            keywords: post.keywords.join(', '),
            inLanguage: 'en-AE',
            author: org,
            publisher: org,
            mainEntityOfPage: { '@type': 'WebPage', '@id': abs(urlPath) },
          }),
        ],
      }),
    )
  }

  // public/sitemap.xml is hand-written; append the blog URLs to the built copy.
  if (blogPosts.length) {
    const sitemapFile = path.join(dist, 'sitemap.xml')
    const sitemap = await readFile(sitemapFile, 'utf8')
    if (!sitemap.includes('</urlset>')) throw new Error('dist/sitemap.xml has no </urlset>')
    const entry = (urlPath, lastmod, changefreq, priority) =>
      `  <url>\n    <loc>${esc(abs(urlPath))}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${changefreq}</changefreq>\n    <priority>${priority}</priority>\n  </url>\n`
    const entries = [
      entry('/blog/', blogPosts[0].datePublished, 'weekly', '0.7'),
      ...blogPosts.map((p) => entry(postPath(p), p.datePublished, 'monthly', '0.6')),
    ].join('')
    await writeFile(sitemapFile, sitemap.replace('</urlset>', () => `${entries}</urlset>`))
    console.log(`sitemap: added ${blogPosts.length + 1} blog URLs`)
  }
} finally {
  await vite.close()
}
